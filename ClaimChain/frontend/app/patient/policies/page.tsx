"use client";

import { DashboardLayout } from "@/components/layout";
import { Card, CardHeader, CardTitle, Badge, Button } from "@/components/ui";
import { useAccount, useReadContract, useReadContracts } from "wagmi";
import { CONTRACT_ADDRESSES, POLICY_REGISTRY_ABI } from "@/lib/contracts";
import {
  formatUSDC,
  formatDate,
  COVERAGE_TYPES,
  POLICY_STATUS,
  getStatusColor,
} from "@/lib/utils";
import { Shield, Calendar, DollarSign, FileText, Info } from "lucide-react";
import { motion } from "framer-motion";

export default function PatientPoliciesPage() {
  const { address } = useAccount();

  // Get patient policies
  const { data: policyIds } = useReadContract({
    address: CONTRACT_ADDRESSES.policyRegistry,
    abi: POLICY_REGISTRY_ABI,
    functionName: "getPatientPolicies",
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  });

  // Get all policies details
  const allPolicyIds = (policyIds as bigint[]) || [];
  const { data: allPolicies, isLoading } = useReadContracts({
    contracts: allPolicyIds.map((id) => ({
      address: CONTRACT_ADDRESSES.policyRegistry,
      abi: POLICY_REGISTRY_ABI,
      functionName: "getPolicy",
      args: [id],
    })),
    query: { enabled: allPolicyIds.length > 0 },
  });

  return (
    <DashboardLayout
      role="patient"
      title="My Policies"
      subtitle="View your insurance policies"
    >
      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : allPolicies && allPolicies.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {allPolicies.map((policy, index) => {
            if (!policy.result) return null;
            const p = policy.result as {
              policyId: bigint;
              policyNumber: string;
              coverageType: number;
              maxCoverage: bigint;
              usedCoverage: bigint;
              deductible: bigint;
              copayPercentage: bigint;
              startDate: bigint;
              endDate: bigint;
              status: number;
              coveredProcedures: string[];
              insurer: string;
            };

            const remainingCoverage = p.maxCoverage - p.usedCoverage;
            const coveragePercentage = (Number(p.usedCoverage) / Number(p.maxCoverage)) * 100;

            return (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Card variant="elevated" className="h-full">
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-primary-100 flex items-center justify-center">
                          <Shield className="w-6 h-6 text-primary-500" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-gray-900">{p.policyNumber}</h3>
                          <p className="text-sm text-gray-500">
                            {COVERAGE_TYPES[p.coverageType]} Plan
                          </p>
                        </div>
                      </div>
                      <Badge className={getStatusColor(p.status, "policy")}>
                        {POLICY_STATUS[p.status]}
                      </Badge>
                    </div>
                  </CardHeader>

                  {/* Coverage Progress */}
                  <div className="px-6 py-4">
                    <div className="flex justify-between text-sm mb-2">
                      <span className="text-gray-500">Coverage Used</span>
                      <span className="font-medium">
                        {formatUSDC(p.usedCoverage)} / {formatUSDC(p.maxCoverage)}
                      </span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary-500 rounded-full transition-all duration-500"
                        style={{ width: `${Math.min(coveragePercentage, 100)}%` }}
                      />
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      {formatUSDC(remainingCoverage)} remaining
                    </p>
                  </div>

                  {/* Policy Details */}
                  <div className="px-6 pb-4 space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="flex items-center gap-2">
                        <DollarSign className="w-4 h-4 text-gray-400" />
                        <div>
                          <p className="text-xs text-gray-500">Deductible</p>
                          <p className="font-medium">{formatUSDC(p.deductible)}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-gray-400" />
                        <div>
                          <p className="text-xs text-gray-500">Copay</p>
                          <p className="font-medium">{p.copayPercentage.toString()}%</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-gray-400" />
                        <div>
                          <p className="text-xs text-gray-500">Start Date</p>
                          <p className="font-medium">{formatDate(p.startDate)}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-gray-400" />
                        <div>
                          <p className="text-xs text-gray-500">End Date</p>
                          <p className="font-medium">{formatDate(p.endDate)}</p>
                        </div>
                      </div>
                    </div>

                    {/* Covered Procedures */}
                    {p.coveredProcedures.length > 0 && (
                      <div className="pt-4 border-t border-gray-100">
                        <p className="text-xs text-gray-500 mb-2 flex items-center gap-1">
                          <Info className="w-3 h-3" />
                          Covered Procedures
                        </p>
                        <div className="flex flex-wrap gap-1">
                          {p.coveredProcedures.slice(0, 5).map((code) => (
                            <Badge key={code} variant="default" size="sm">
                              {code}
                            </Badge>
                          ))}
                          {p.coveredProcedures.length > 5 && (
                            <Badge variant="default" size="sm">
                              +{p.coveredProcedures.length - 5} more
                            </Badge>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </div>
      ) : (
        <Card variant="elevated" className="text-center py-12">
          <Shield className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">No Policies Found</h3>
          <p className="text-gray-500 mb-6 max-w-md mx-auto">
            You don't have any insurance policies yet. Contact your insurer to get started.
          </p>
        </Card>
      )}
    </DashboardLayout>
  );
}
