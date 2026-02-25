"use client";

import { DashboardLayout } from "@/components/layout";
import { StatsCard, Card, CardHeader, CardTitle, Button, Badge } from "@/components/ui";
import { useAccount, useReadContract, useReadContracts } from "wagmi";
import { CONTRACT_ADDRESSES, CLAIM_PROCESSOR_ABI } from "@/lib/contracts";
import { formatUSDC, formatDate, CLAIM_STATUS, getStatusColor } from "@/lib/utils";
import {
  FileText,
  Clock,
  CheckCircle,
  XCircle,
  Plus,
  ArrowRight,
  AlertCircle,
} from "lucide-react";
import Link from "next/link";
import { motion } from "framer-motion";

export default function HospitalDashboard() {
  const { address, isConnected } = useAccount();

  // Get hospital claims
  const { data: claimIds } = useReadContract({
    address: CONTRACT_ADDRESSES.claimProcessor,
    abi: CLAIM_PROCESSOR_ABI,
    functionName: "getHospitalClaims",
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  });

  // Get recent claims details (last 10)
  const recentClaimIds = (claimIds as bigint[])?.slice(-10).reverse() || [];
  const { data: recentClaims } = useReadContracts({
    contracts: recentClaimIds.map((id) => ({
      address: CONTRACT_ADDRESSES.claimProcessor,
      abi: CLAIM_PROCESSOR_ABI,
      functionName: "getClaim",
      args: [id],
    })),
    query: { enabled: recentClaimIds.length > 0 },
  });

  // Calculate stats
  const totalClaims = (claimIds as bigint[])?.length || 0;

  const approvedClaims = recentClaims?.filter(
    (c) => c.result && [2, 4].includes((c.result as { status: number }).status)
  ).length || 0;

  const rejectedClaims = recentClaims?.filter(
    (c) => c.result && (c.result as { status: number }).status === 3
  ).length || 0;

  const pendingClaims = recentClaims?.filter(
    (c) => c.result && [0, 1].includes((c.result as { status: number }).status)
  ).length || 0;

  if (!isConnected) {
    return (
      <DashboardLayout role="hospital" title="Hospital Portal">
        <div className="flex flex-col items-center justify-center h-[60vh] text-center">
          <div className="w-16 h-16 rounded-full bg-secondary-100 flex items-center justify-center mb-4">
            <AlertCircle className="w-8 h-8 text-secondary-500" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Wallet Not Connected
          </h2>
          <p className="text-gray-600 mb-6 max-w-md">
            Please connect your hospital wallet to submit and track insurance claims.
          </p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      role="hospital"
      title="Hospital Portal"
      subtitle="Submit and manage patient claims"
    >
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatsCard
          title="Total Claims Submitted"
          value={totalClaims}
          icon={FileText}
          iconColor="text-secondary-500"
          iconBgColor="bg-secondary-50"
        />
        <StatsCard
          title="Approved"
          value={approvedClaims}
          icon={CheckCircle}
          iconColor="text-success-600"
          iconBgColor="bg-success-50"
        />
        <StatsCard
          title="Rejected"
          value={rejectedClaims}
          icon={XCircle}
          iconColor="text-error-500"
          iconBgColor="bg-error-50"
        />
        <StatsCard
          title="Pending Review"
          value={pendingClaims}
          icon={Clock}
          iconColor="text-warning-500"
          iconBgColor="bg-warning-50"
        />
      </div>

      {/* Quick Actions & Recent Claims */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Actions */}
        <Card variant="elevated" className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <div className="space-y-3">
            <Link href="/hospital/claims">
              <Button
                variant="primary"
                className="w-full justify-start"
                leftIcon={<Plus className="w-4 h-4" />}
              >
                Submit New Claim
              </Button>
            </Link>
            <Link href="/hospital/history">
              <Button
                variant="ghost"
                className="w-full justify-start"
                leftIcon={<FileText className="w-4 h-4" />}
              >
                View Claim History
              </Button>
            </Link>
          </div>

          {/* Info Box */}
          <div className="mt-6 p-4 bg-secondary-50 rounded-xl">
            <h4 className="font-medium text-secondary-800 mb-2">Hospital Submission</h4>
            <p className="text-sm text-secondary-600">
              As a verified hospital, you can submit claims on behalf of patients.
              Payments for approved claims will be sent directly to your wallet.
            </p>
          </div>
        </Card>

        {/* Recent Claims */}
        <Card variant="elevated" className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Recent Submissions</CardTitle>
            <Link href="/hospital/history">
              <Button variant="ghost" size="sm" rightIcon={<ArrowRight className="w-4 h-4" />}>
                View All
              </Button>
            </Link>
          </CardHeader>

          {recentClaims && recentClaims.length > 0 ? (
            <div className="space-y-3">
              {recentClaims.slice(0, 5).map((claim, index) => {
                if (!claim.result) return null;
                const claimData = claim.result as {
                  claimId: bigint;
                  procedureCode: string;
                  description: string;
                  claimAmount: bigint;
                  approvedAmount: bigint;
                  status: number;
                  submissionDate: bigint;
                  patient: string;
                };

                return (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="flex items-center justify-between p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium text-gray-900">
                          Claim #{claimData.claimId.toString()}
                        </span>
                        <Badge className={getStatusColor(claimData.status)}>
                          {CLAIM_STATUS[claimData.status]}
                        </Badge>
                      </div>
                      <p className="text-sm text-gray-600">
                        {claimData.procedureCode} - {claimData.description.slice(0, 40)}...
                      </p>
                      <p className="text-xs text-gray-400 mt-1">
                        {formatDate(claimData.submissionDate)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-gray-900">
                        {formatUSDC(claimData.claimAmount)}
                      </p>
                      {claimData.status === 4 && (
                        <p className="text-xs text-success-600">
                          Paid: {formatUSDC(claimData.approvedAmount)}
                        </p>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-8">
              <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">No claims submitted yet</p>
              <Link href="/hospital/claims">
                <Button size="sm" className="mt-3">
                  Submit First Claim
                </Button>
              </Link>
            </div>
          )}
        </Card>
      </div>
    </DashboardLayout>
  );
}
