"use client";

import { DashboardLayout } from "@/components/layout";
import { StatsCard, Card, CardHeader, CardTitle, Button, Badge } from "@/components/ui";
import { useAccount, useReadContract, useReadContracts } from "wagmi";
import { CONTRACT_ADDRESSES, POLICY_REGISTRY_ABI, CLAIM_PROCESSOR_ABI } from "@/lib/contracts";
import { formatUSDC, formatDate, CLAIM_STATUS, getStatusColor } from "@/lib/utils";
import {
  FileText,
  Shield,
  DollarSign,
  Clock,
  Plus,
  ArrowRight,
  AlertCircle,
} from "lucide-react";
import Link from "next/link";
import { motion } from "framer-motion";

export default function PatientDashboard() {
  const { address, isConnected } = useAccount();

  // Check if patient is registered
  const { data: isRegistered } = useReadContract({
    address: CONTRACT_ADDRESSES.policyRegistry,
    abi: POLICY_REGISTRY_ABI,
    functionName: "isPatientRegistered",
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  });

  // Get patient data
  const { data: patientData } = useReadContract({
    address: CONTRACT_ADDRESSES.policyRegistry,
    abi: POLICY_REGISTRY_ABI,
    functionName: "getPatient",
    args: address ? [address] : undefined,
    query: { enabled: !!address && !!isRegistered },
  });

  // Get patient claims
  const { data: claimIds } = useReadContract({
    address: CONTRACT_ADDRESSES.claimProcessor,
    abi: CLAIM_PROCESSOR_ABI,
    functionName: "getPatientClaims",
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  });

  // Get recent claims details (last 5)
  const recentClaimIds = (claimIds as bigint[])?.slice(-5).reverse() || [];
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
  const totalPolicies = (patientData as { policyIds: bigint[] })?.policyIds?.length || 0;

  // Sum up paid amounts from claims
  const paidClaims = recentClaims?.filter(
    (c) => c.result && (c.result as { status: number }).status === 4
  ) || [];
  const totalPaid = paidClaims.reduce(
    (sum, c) => sum + BigInt((c.result as { approvedAmount: bigint })?.approvedAmount || 0),
    BigInt(0)
  );

  const pendingClaims = recentClaims?.filter(
    (c) => c.result && [0, 1].includes((c.result as { status: number }).status)
  ).length || 0;

  if (!isConnected) {
    return (
      <DashboardLayout role="patient" title="Patient Dashboard">
        <div className="flex flex-col items-center justify-center h-[60vh] text-center">
          <div className="w-16 h-16 rounded-full bg-primary-100 flex items-center justify-center mb-4">
            <AlertCircle className="w-8 h-8 text-primary-500" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Wallet Not Connected
          </h2>
          <p className="text-gray-600 mb-6 max-w-md">
            Please connect your wallet to access your patient dashboard and manage your insurance claims.
          </p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      role="patient"
      title="Patient Dashboard"
      subtitle={`Welcome back${patientData ? `, ${(patientData as { name: string }).name}` : ""}`}
    >
      {/* Registration Banner */}
      {!isRegistered && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 bg-warning-50 border border-warning-200 rounded-xl p-4 flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-warning-500" />
            <div>
              <p className="font-medium text-warning-800">Complete Your Registration</p>
              <p className="text-sm text-warning-600">
                Register as a patient to access all features
              </p>
            </div>
          </div>
          <Link href="/patient/register">
            <Button size="sm">Register Now</Button>
          </Link>
        </motion.div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatsCard
          title="Total Claims"
          value={totalClaims}
          icon={FileText}
          iconColor="text-primary-500"
          iconBgColor="bg-primary-50"
        />
        <StatsCard
          title="Active Policies"
          value={totalPolicies}
          icon={Shield}
          iconColor="text-secondary-500"
          iconBgColor="bg-secondary-50"
        />
        <StatsCard
          title="Total Received"
          value={formatUSDC(totalPaid)}
          icon={DollarSign}
          iconColor="text-success-600"
          iconBgColor="bg-success-50"
        />
        <StatsCard
          title="Pending Claims"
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
            <Link href="/patient/claims/new">
              <Button
                variant="outline"
                className="w-full justify-start"
                leftIcon={<Plus className="w-4 h-4" />}
              >
                Submit New Claim
              </Button>
            </Link>
            <Link href="/patient/policies">
              <Button
                variant="ghost"
                className="w-full justify-start"
                leftIcon={<Shield className="w-4 h-4" />}
              >
                View My Policies
              </Button>
            </Link>
            <Link href="/patient/claims">
              <Button
                variant="ghost"
                className="w-full justify-start"
                leftIcon={<FileText className="w-4 h-4" />}
              >
                View All Claims
              </Button>
            </Link>
          </div>
        </Card>

        {/* Recent Claims */}
        <Card variant="elevated" className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Recent Claims</CardTitle>
            <Link href="/patient/claims">
              <Button variant="ghost" size="sm" rightIcon={<ArrowRight className="w-4 h-4" />}>
                View All
              </Button>
            </Link>
          </CardHeader>

          {recentClaims && recentClaims.length > 0 ? (
            <div className="space-y-3">
              {recentClaims.map((claim, index) => {
                if (!claim.result) return null;
                const claimData = claim.result as {
                  claimId: bigint;
                  procedureCode: string;
                  description: string;
                  claimAmount: bigint;
                  status: number;
                  submissionDate: bigint;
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
                          #{claimData.claimId.toString()}
                        </span>
                        <Badge className={getStatusColor(claimData.status)}>
                          {CLAIM_STATUS[claimData.status]}
                        </Badge>
                      </div>
                      <p className="text-sm text-gray-600 truncate max-w-xs">
                        {claimData.description || claimData.procedureCode}
                      </p>
                      <p className="text-xs text-gray-400 mt-1">
                        {formatDate(claimData.submissionDate)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-gray-900">
                        {formatUSDC(claimData.claimAmount)}
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-8">
              <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">No claims yet</p>
              <Link href="/patient/claims/new">
                <Button size="sm" className="mt-3">
                  Submit Your First Claim
                </Button>
              </Link>
            </div>
          )}
        </Card>
      </div>
    </DashboardLayout>
  );
}
