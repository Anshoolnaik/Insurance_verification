"use client";

import { DashboardLayout } from "@/components/layout";
import { Card, CardHeader, CardTitle, CardContent, StatsCard, Badge } from "@/components/ui";
import { useReadContract } from "wagmi";
import { CONTRACT_ADDRESSES, CLAIM_PROCESSOR_ABI, PAYOUT_MANAGER_ABI, POLICY_REGISTRY_ABI } from "@/lib/contracts";
import { formatUSDC } from "@/lib/utils";
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  FileText,
  Shield,
  Percent,
  BarChart3,
  PieChart as PieChartIcon,
  Activity,
} from "lucide-react";
import { motion } from "framer-motion";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  Legend,
} from "recharts";

export default function AuditorAnalyticsPage() {
  // Get claim stats
  const { data: claimStats } = useReadContract({
    address: CONTRACT_ADDRESSES.claimProcessor,
    abi: CLAIM_PROCESSOR_ABI,
    functionName: "getStats",
  });

  // Get treasury stats
  const { data: treasuryStats } = useReadContract({
    address: CONTRACT_ADDRESSES.payoutManager,
    abi: PAYOUT_MANAGER_ABI,
    functionName: "getTreasuryStats",
  });

  // Get treasury balance
  const { data: treasuryBalance } = useReadContract({
    address: CONTRACT_ADDRESSES.payoutManager,
    abi: PAYOUT_MANAGER_ABI,
    functionName: "getBalance",
  });

  // Get total policies
  const { data: totalPolicies } = useReadContract({
    address: CONTRACT_ADDRESSES.policyRegistry,
    abi: POLICY_REGISTRY_ABI,
    functionName: "getTotalPolicies",
  });

  const stats = claimStats as {
    totalClaims: bigint;
    approvedClaims: bigint;
    rejectedClaims: bigint;
    pendingClaims: bigint;
    totalAmountClaimed: bigint;
    totalAmountPaid: bigint;
  } | undefined;

  const treasury = treasuryStats as {
    totalDeposited: bigint;
    totalPaidOut: bigint;
    totalRefunded: bigint;
    payoutCount: bigint;
  } | undefined;

  // Calculate metrics
  const approvalRate = stats && Number(stats.totalClaims) > 0
    ? ((Number(stats.approvedClaims) / Number(stats.totalClaims)) * 100).toFixed(1)
    : "0";

  const rejectionRate = stats && Number(stats.totalClaims) > 0
    ? ((Number(stats.rejectedClaims) / Number(stats.totalClaims)) * 100).toFixed(1)
    : "0";

  const avgClaimAmount = stats && Number(stats.totalClaims) > 0
    ? Number(stats.totalAmountClaimed) / Number(stats.totalClaims)
    : 0;

  const avgPayoutAmount = stats && Number(stats.approvedClaims) > 0
    ? Number(stats.totalAmountPaid) / Number(stats.approvedClaims)
    : 0;

  const payoutRatio = stats && Number(stats.totalAmountClaimed) > 0
    ? ((Number(stats.totalAmountPaid) / Number(stats.totalAmountClaimed)) * 100).toFixed(1)
    : "0";

  // Chart data
  const claimDistribution = stats ? [
    { name: "Approved", value: Number(stats.approvedClaims), color: "#10B981" },
    { name: "Rejected", value: Number(stats.rejectedClaims), color: "#EF4444" },
    { name: "Pending", value: Number(stats.pendingClaims), color: "#F59E0B" },
  ] : [];

  const financialData = [
    {
      name: "Claims",
      claimed: stats ? Number(stats.totalAmountClaimed) / 1_000_000 : 0,
      paid: stats ? Number(stats.totalAmountPaid) / 1_000_000 : 0,
    },
    {
      name: "Treasury",
      deposited: treasury ? Number(treasury.totalDeposited) / 1_000_000 : 0,
      paidOut: treasury ? Number(treasury.totalPaidOut) / 1_000_000 : 0,
    },
  ];

  // Mock trend data
  const monthlyTrend = [
    { month: "Jan", claims: 12, approved: 8, rejected: 2, pending: 2 },
    { month: "Feb", claims: 18, approved: 14, rejected: 3, pending: 1 },
    { month: "Mar", claims: 15, approved: 10, rejected: 4, pending: 1 },
    { month: "Apr", claims: 25, approved: 18, rejected: 5, pending: 2 },
    { month: "May", claims: 22, approved: 16, rejected: 4, pending: 2 },
    { month: "Jun", claims: 30, approved: 22, rejected: 6, pending: 2 },
  ];

  return (
    <DashboardLayout
      role="auditor"
      title="Analytics"
      subtitle="System-wide analytics and insights"
    >
      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatsCard
          title="Approval Rate"
          value={`${approvalRate}%`}
          icon={TrendingUp}
          iconColor="text-success-600"
          iconBgColor="bg-success-50"
        />
        <StatsCard
          title="Rejection Rate"
          value={`${rejectionRate}%`}
          icon={TrendingDown}
          iconColor="text-error-500"
          iconBgColor="bg-error-50"
        />
        <StatsCard
          title="Avg Claim Amount"
          value={formatUSDC(BigInt(Math.round(avgClaimAmount)))}
          icon={DollarSign}
          iconColor="text-primary-500"
          iconBgColor="bg-primary-50"
        />
        <StatsCard
          title="Payout Ratio"
          value={`${payoutRatio}%`}
          icon={Percent}
          iconColor="text-info-500"
          iconBgColor="bg-info-50"
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Claim Distribution */}
        <Card variant="elevated">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PieChartIcon className="w-5 h-5" />
              Claim Distribution
            </CardTitle>
          </CardHeader>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={claimDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {claimDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Monthly Trend */}
        <Card variant="elevated" className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="w-5 h-5" />
              Monthly Claims Trend
            </CardTitle>
          </CardHeader>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyTrend}>
                <defs>
                  <linearGradient id="colorApproved" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorRejected" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#EF4444" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#EF4444" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="month" axisLine={false} tickLine={false} />
                <YAxis axisLine={false} tickLine={false} />
                <Tooltip />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="approved"
                  stroke="#10B981"
                  fillOpacity={1}
                  fill="url(#colorApproved)"
                />
                <Area
                  type="monotone"
                  dataKey="rejected"
                  stroke="#EF4444"
                  fillOpacity={1}
                  fill="url(#colorRejected)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* System Overview */}
        <Card variant="elevated">
          <CardHeader>
            <CardTitle>System Overview</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between items-center p-3 bg-gray-50 rounded-xl">
                <div className="flex items-center gap-3">
                  <FileText className="w-5 h-5 text-gray-400" />
                  <span className="text-gray-600">Total Claims</span>
                </div>
                <span className="font-semibold">{stats ? Number(stats.totalClaims) : 0}</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-gray-50 rounded-xl">
                <div className="flex items-center gap-3">
                  <Shield className="w-5 h-5 text-gray-400" />
                  <span className="text-gray-600">Total Policies</span>
                </div>
                <span className="font-semibold">{totalPolicies ? Number(totalPolicies) : 0}</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-gray-50 rounded-xl">
                <div className="flex items-center gap-3">
                  <DollarSign className="w-5 h-5 text-gray-400" />
                  <span className="text-gray-600">Total Claimed</span>
                </div>
                <span className="font-semibold">{stats ? formatUSDC(stats.totalAmountClaimed) : "$0.00"}</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-success-50 rounded-xl">
                <div className="flex items-center gap-3">
                  <TrendingUp className="w-5 h-5 text-success-500" />
                  <span className="text-success-700">Total Paid Out</span>
                </div>
                <span className="font-semibold text-success-700">{stats ? formatUSDC(stats.totalAmountPaid) : "$0.00"}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Treasury Health */}
        <Card variant="elevated">
          <CardHeader>
            <CardTitle>Treasury Health</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Balance Indicator */}
              <div className="p-4 bg-primary-50 rounded-xl">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-primary-700">Current Balance</span>
                  <span className="text-2xl font-bold text-primary-700">
                    {treasuryBalance ? formatUSDC(treasuryBalance as bigint) : "$0.00"}
                  </span>
                </div>
                <div className="h-2 bg-primary-200 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{
                      width: treasury && Number(treasury.totalDeposited) > 0
                        ? `${Math.min((Number(treasuryBalance || 0) / Number(treasury.totalDeposited)) * 100, 100)}%`
                        : "0%"
                    }}
                    className="h-full bg-primary-500 rounded-full"
                    transition={{ duration: 0.5 }}
                  />
                </div>
                <p className="text-xs text-primary-600 mt-1">
                  {treasury && Number(treasury.totalDeposited) > 0
                    ? `${((Number(treasuryBalance || 0) / Number(treasury.totalDeposited)) * 100).toFixed(1)}% of total deposits`
                    : "No deposits yet"}
                </p>
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-gray-50 rounded-xl">
                  <p className="text-xs text-gray-500">Total Deposited</p>
                  <p className="font-semibold">{treasury ? formatUSDC(treasury.totalDeposited) : "$0.00"}</p>
                </div>
                <div className="p-3 bg-gray-50 rounded-xl">
                  <p className="text-xs text-gray-500">Total Paid Out</p>
                  <p className="font-semibold">{treasury ? formatUSDC(treasury.totalPaidOut) : "$0.00"}</p>
                </div>
                <div className="p-3 bg-gray-50 rounded-xl">
                  <p className="text-xs text-gray-500">Refunded</p>
                  <p className="font-semibold">{treasury ? formatUSDC(treasury.totalRefunded) : "$0.00"}</p>
                </div>
                <div className="p-3 bg-gray-50 rounded-xl">
                  <p className="text-xs text-gray-500">Payout Count</p>
                  <p className="font-semibold">{treasury ? Number(treasury.payoutCount) : 0}</p>
                </div>
              </div>

              {/* Avg Payout */}
              <div className="pt-3 border-t border-gray-100">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Average Payout</span>
                  <span className="font-medium">{formatUSDC(BigInt(Math.round(avgPayoutAmount)))}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
