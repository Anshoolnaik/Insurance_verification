"use client";

import { DashboardLayout } from "@/components/layout";
import { StatsCard, Card, CardHeader, CardTitle, Button, Badge } from "@/components/ui";
import { useAccount, useReadContract } from "wagmi";
import { CONTRACT_ADDRESSES, CLAIM_PROCESSOR_ABI, PAYOUT_MANAGER_ABI, POLICY_REGISTRY_ABI } from "@/lib/contracts";
import { formatUSDC, CLAIM_STATUS, getStatusColor } from "@/lib/utils";
import {
  FileText,
  Shield,
  DollarSign,
  Clock,
  TrendingUp,
  Users,
  ArrowRight,
  AlertCircle,
  CheckCircle,
  XCircle,
} from "lucide-react";
import Link from "next/link";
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
} from "recharts";

export default function InsurerDashboard() {
  const { address, isConnected } = useAccount();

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

  // Chart data
  const claimStatusData = stats ? [
    { name: "Approved", value: Number(stats.approvedClaims), color: "#10B981" },
    { name: "Rejected", value: Number(stats.rejectedClaims), color: "#EF4444" },
    { name: "Pending", value: Number(stats.pendingClaims), color: "#F59E0B" },
  ] : [];

  if (!isConnected) {
    return (
      <DashboardLayout role="insurer" title="Insurer Admin">
        <div className="flex flex-col items-center justify-center h-[60vh] text-center">
          <div className="w-16 h-16 rounded-full bg-primary-100 flex items-center justify-center mb-4">
            <AlertCircle className="w-8 h-8 text-primary-500" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Admin Access Required
          </h2>
          <p className="text-gray-600 mb-6 max-w-md">
            Please connect your insurer wallet to access the admin dashboard.
          </p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      role="insurer"
      title="Insurer Dashboard"
      subtitle="Manage policies, claims, and treasury"
    >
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
          title="Active Policies"
          value={totalPolicies ? Number(totalPolicies) : 0}
          icon={Shield}
          iconColor="text-secondary-500"
          iconBgColor="bg-secondary-50"
        />
        <StatsCard
          title="Treasury Balance"
          value={treasuryBalance ? formatUSDC(treasuryBalance as bigint) : "$0.00"}
          icon={DollarSign}
          iconColor="text-success-600"
          iconBgColor="bg-success-50"
        />
        <StatsCard
          title="Pending Review"
          value={stats ? Number(stats.pendingClaims) : 0}
          icon={Clock}
          iconColor="text-warning-500"
          iconBgColor="bg-warning-50"
        />
      </div>

      {/* Charts & Actions Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Claim Status Chart */}
        <Card variant="elevated" className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Claims Overview</CardTitle>
          </CardHeader>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Pie Chart */}
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={claimStatusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {claimStatusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Stats Summary */}
            <div className="flex flex-col justify-center space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-success-50 flex items-center justify-center">
                  <CheckCircle className="w-5 h-5 text-success-500" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">
                    {stats ? Number(stats.approvedClaims) : 0}
                  </p>
                  <p className="text-sm text-gray-500">Approved Claims</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-error-50 flex items-center justify-center">
                  <XCircle className="w-5 h-5 text-error-500" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">
                    {stats ? Number(stats.rejectedClaims) : 0}
                  </p>
                  <p className="text-sm text-gray-500">Rejected Claims</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-warning-50 flex items-center justify-center">
                  <Clock className="w-5 h-5 text-warning-500" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">
                    {stats ? Number(stats.pendingClaims) : 0}
                  </p>
                  <p className="text-sm text-gray-500">Pending Review</p>
                </div>
              </div>
            </div>
          </div>
        </Card>

        {/* Quick Actions */}
        <Card variant="elevated">
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <div className="space-y-3">
            <Link href="/insurer/claims">
              <Button
                variant="primary"
                className="w-full justify-start"
                leftIcon={<FileText className="w-4 h-4" />}
              >
                Review Pending Claims
              </Button>
            </Link>
            <Link href="/insurer/policies">
              <Button
                variant="outline"
                className="w-full justify-start"
                leftIcon={<Shield className="w-4 h-4" />}
              >
                Manage Policies
              </Button>
            </Link>
            <Link href="/insurer/treasury">
              <Button
                variant="ghost"
                className="w-full justify-start"
                leftIcon={<DollarSign className="w-4 h-4" />}
              >
                Treasury Management
              </Button>
            </Link>
            <Link href="/insurer/hospitals">
              <Button
                variant="ghost"
                className="w-full justify-start"
                leftIcon={<Users className="w-4 h-4" />}
              >
                Manage Hospitals
              </Button>
            </Link>
          </div>
        </Card>
      </div>

      {/* Financial Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Claims Financial Summary */}
        <Card variant="elevated">
          <CardHeader>
            <CardTitle>Claims Financial Summary</CardTitle>
          </CardHeader>
          <div className="space-y-4">
            <div className="flex justify-between items-center p-4 bg-gray-50 rounded-xl">
              <div>
                <p className="text-sm text-gray-500">Total Amount Claimed</p>
                <p className="text-2xl font-bold text-gray-900">
                  {stats ? formatUSDC(stats.totalAmountClaimed) : "$0.00"}
                </p>
              </div>
              <TrendingUp className="w-8 h-8 text-gray-300" />
            </div>
            <div className="flex justify-between items-center p-4 bg-success-50 rounded-xl">
              <div>
                <p className="text-sm text-success-600">Total Amount Paid</p>
                <p className="text-2xl font-bold text-success-700">
                  {stats ? formatUSDC(stats.totalAmountPaid) : "$0.00"}
                </p>
              </div>
              <DollarSign className="w-8 h-8 text-success-300" />
            </div>
          </div>
        </Card>

        {/* Treasury Summary */}
        <Card variant="elevated">
          <CardHeader>
            <CardTitle>Treasury Summary</CardTitle>
            <Link href="/insurer/treasury">
              <Button variant="ghost" size="sm" rightIcon={<ArrowRight className="w-4 h-4" />}>
                Details
              </Button>
            </Link>
          </CardHeader>
          <div className="space-y-4">
            <div className="flex justify-between items-center p-4 bg-primary-50 rounded-xl">
              <div>
                <p className="text-sm text-primary-600">Current Balance</p>
                <p className="text-2xl font-bold text-primary-700">
                  {treasuryBalance ? formatUSDC(treasuryBalance as bigint) : "$0.00"}
                </p>
              </div>
              <DollarSign className="w-8 h-8 text-primary-300" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 bg-gray-50 rounded-xl">
                <p className="text-xs text-gray-500">Total Deposited</p>
                <p className="font-semibold text-gray-900">
                  {treasury ? formatUSDC(treasury.totalDeposited) : "$0.00"}
                </p>
              </div>
              <div className="p-3 bg-gray-50 rounded-xl">
                <p className="text-xs text-gray-500">Total Payouts</p>
                <p className="font-semibold text-gray-900">
                  {treasury ? Number(treasury.payoutCount) : 0}
                </p>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}
