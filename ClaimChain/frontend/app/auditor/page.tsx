"use client";

import { DashboardLayout } from "@/components/layout";
import { StatsCard, Card, CardHeader, CardTitle, Badge } from "@/components/ui";
import { useReadContract, useReadContracts } from "wagmi";
import { CONTRACT_ADDRESSES, CLAIM_PROCESSOR_ABI, PAYOUT_MANAGER_ABI, POLICY_REGISTRY_ABI } from "@/lib/contracts";
import { formatUSDC, formatDateTime, CLAIM_STATUS, getStatusColor, shortenAddress } from "@/lib/utils";
import {
  FileText,
  Shield,
  DollarSign,
  Eye,
  TrendingUp,
  Activity,
  BarChart3,
} from "lucide-react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from "recharts";

export default function AuditorDashboard() {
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

  // Get total claims
  const { data: totalClaimsCount } = useReadContract({
    address: CONTRACT_ADDRESSES.claimProcessor,
    abi: CLAIM_PROCESSOR_ABI,
    functionName: "getTotalClaims",
  });

  // Get recent claims for activity feed
  const claimCount = totalClaimsCount ? Number(totalClaimsCount) : 0;
  const recentClaimIds = Array.from(
    { length: Math.min(claimCount, 10) },
    (_, i) => BigInt(claimCount - i)
  );

  const { data: recentClaims } = useReadContracts({
    contracts: recentClaimIds.map((id) => ({
      address: CONTRACT_ADDRESSES.claimProcessor,
      abi: CLAIM_PROCESSOR_ABI,
      functionName: "getClaim",
      args: [id],
    })),
    query: { enabled: recentClaimIds.length > 0 },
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

  // Calculate rates
  const approvalRate = stats && Number(stats.totalClaims) > 0
    ? ((Number(stats.approvedClaims) / Number(stats.totalClaims)) * 100).toFixed(1)
    : "0";

  const avgClaimAmount = stats && Number(stats.totalClaims) > 0
    ? Number(stats.totalAmountClaimed) / Number(stats.totalClaims)
    : 0;

  // Chart data
  const claimDistribution = stats ? [
    { name: "Approved", value: Number(stats.approvedClaims), color: "#10B981" },
    { name: "Rejected", value: Number(stats.rejectedClaims), color: "#EF4444" },
    { name: "Pending", value: Number(stats.pendingClaims), color: "#F59E0B" },
  ] : [];

  // Mock trend data (in production, this would come from historical data)
  const trendData = [
    { month: "Jan", claims: 12, amount: 15000 },
    { month: "Feb", claims: 18, amount: 22000 },
    { month: "Mar", claims: 15, amount: 18000 },
    { month: "Apr", claims: 25, amount: 32000 },
    { month: "May", claims: 22, amount: 28000 },
    { month: "Jun", claims: 30, amount: 38000 },
  ];

  return (
    <DashboardLayout
      role="auditor"
      title="Auditor Dashboard"
      subtitle="Read-only view of system analytics"
    >
      {/* Info Banner */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6 bg-gray-50 border border-gray-200 rounded-xl p-4 flex items-center gap-3"
      >
        <Eye className="w-5 h-5 text-gray-500" />
        <p className="text-sm text-gray-600">
          You are viewing the system in <strong>read-only auditor mode</strong>. All data is live from the blockchain.
        </p>
      </motion.div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatsCard
          title="Total Claims"
          value={stats ? Number(stats.totalClaims) : 0}
          icon={FileText}
          iconColor="text-primary-500"
          iconBgColor="bg-primary-50"
        />
        <StatsCard
          title="Total Policies"
          value={totalPolicies ? Number(totalPolicies) : 0}
          icon={Shield}
          iconColor="text-secondary-500"
          iconBgColor="bg-secondary-50"
        />
        <StatsCard
          title="Total Paid Out"
          value={stats ? formatUSDC(stats.totalAmountPaid) : "$0.00"}
          icon={DollarSign}
          iconColor="text-success-600"
          iconBgColor="bg-success-50"
        />
        <StatsCard
          title="Approval Rate"
          value={`${approvalRate}%`}
          icon={TrendingUp}
          iconColor="text-info-500"
          iconBgColor="bg-info-50"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Claim Distribution */}
        <Card variant="elevated">
          <CardHeader>
            <CardTitle>Claim Distribution</CardTitle>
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

        {/* Claims Trend */}
        <Card variant="elevated" className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Claims Trend</CardTitle>
          </CardHeader>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData}>
                <defs>
                  <linearGradient id="colorClaims" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0066FF" stopOpacity={0.1} />
                    <stop offset="95%" stopColor="#0066FF" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="month" axisLine={false} tickLine={false} />
                <YAxis axisLine={false} tickLine={false} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="claims"
                  stroke="#0066FF"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorClaims)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Financial & Activity Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Financial Summary */}
        <Card variant="elevated">
          <CardHeader>
            <CardTitle>Financial Summary</CardTitle>
          </CardHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-gray-50 rounded-xl">
                <p className="text-sm text-gray-500">Total Claimed</p>
                <p className="text-xl font-bold text-gray-900">
                  {stats ? formatUSDC(stats.totalAmountClaimed) : "$0.00"}
                </p>
              </div>
              <div className="p-4 bg-success-50 rounded-xl">
                <p className="text-sm text-success-600">Total Paid</p>
                <p className="text-xl font-bold text-success-700">
                  {stats ? formatUSDC(stats.totalAmountPaid) : "$0.00"}
                </p>
              </div>
              <div className="p-4 bg-primary-50 rounded-xl">
                <p className="text-sm text-primary-600">Treasury Balance</p>
                <p className="text-xl font-bold text-primary-700">
                  {treasuryBalance ? formatUSDC(treasuryBalance as bigint) : "$0.00"}
                </p>
              </div>
              <div className="p-4 bg-gray-50 rounded-xl">
                <p className="text-sm text-gray-500">Avg Claim Amount</p>
                <p className="text-xl font-bold text-gray-900">
                  {formatUSDC(BigInt(Math.round(avgClaimAmount)))}
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-gray-100">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Total Deposits</span>
                <span className="font-medium">
                  {treasury ? formatUSDC(treasury.totalDeposited) : "$0.00"}
                </span>
              </div>
              <div className="flex justify-between text-sm mt-2">
                <span className="text-gray-500">Payout Count</span>
                <span className="font-medium">
                  {treasury ? Number(treasury.payoutCount) : 0}
                </span>
              </div>
            </div>
          </div>
        </Card>

        {/* Recent Activity */}
        <Card variant="elevated">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <Link href="/auditor/claims">
              <Badge variant="info" className="cursor-pointer">View All</Badge>
            </Link>
          </CardHeader>
          <div className="space-y-3 max-h-80 overflow-y-auto">
            {recentClaims?.map((claim, index) => {
              if (!claim.result) return null;
              const claimData = claim.result as {
                claimId: bigint;
                patient: string;
                claimAmount: bigint;
                status: number;
                submissionDate: bigint;
              };

              return (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.03 }}
                  className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg"
                >
                  <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center">
                    <Activity className="w-4 h-4 text-gray-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      Claim #{claimData.claimId.toString()}
                    </p>
                    <p className="text-xs text-gray-500">
                      {shortenAddress(claimData.patient)} • {formatDateTime(claimData.submissionDate)}
                    </p>
                  </div>
                  <div className="text-right">
                    <Badge size="sm" className={getStatusColor(claimData.status)}>
                      {CLAIM_STATUS[claimData.status]}
                    </Badge>
                    <p className="text-xs text-gray-500 mt-1">
                      {formatUSDC(claimData.claimAmount)}
                    </p>
                  </div>
                </motion.div>
              );
            })}

            {(!recentClaims || recentClaims.length === 0) && (
              <div className="text-center py-8">
                <Activity className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500">No recent activity</p>
              </div>
            )}
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}
