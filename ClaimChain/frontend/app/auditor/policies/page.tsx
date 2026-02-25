"use client";

import { useState } from "react";
import { DashboardLayout } from "@/components/layout";
import {
  Card,
  CardHeader,
  CardTitle,
  Button,
  Badge,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  Input,
  Modal,
} from "@/components/ui";
import { useReadContract, useReadContracts } from "wagmi";
import { CONTRACT_ADDRESSES, POLICY_REGISTRY_ABI } from "@/lib/contracts";
import {
  formatUSDC,
  formatDate,
  COVERAGE_TYPES,
  shortenAddress,
} from "@/lib/utils";
import { Search, Shield, Eye, Info } from "lucide-react";
import { motion } from "framer-motion";

export default function AuditorPoliciesPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedPolicy, setSelectedPolicy] = useState<any>(null);

  // Get total policies count
  const { data: totalPolicies } = useReadContract({
    address: CONTRACT_ADDRESSES.policyRegistry,
    abi: POLICY_REGISTRY_ABI,
    functionName: "getTotalPolicies",
  });

  // Generate policy IDs to fetch
  const policyCount = totalPolicies ? Number(totalPolicies) : 0;
  const policyIdsToFetch = Array.from(
    { length: Math.min(policyCount, 100) },
    (_, i) => BigInt(i + 1)
  );

  // Get all policies details
  const { data: allPolicies, isLoading } = useReadContracts({
    contracts: policyIdsToFetch.map((id) => ({
      address: CONTRACT_ADDRESSES.policyRegistry,
      abi: POLICY_REGISTRY_ABI,
      functionName: "getPolicy",
      args: [id],
    })),
    query: { enabled: policyCount > 0 },
  });

  // Filter policies
  const filteredPolicies = allPolicies?.filter((policy) => {
    if (!policy.result) return false;
    const policyData = policy.result as {
      policyId: bigint;
      policyNumber: string;
      patient: string;
      insurer: string;
    };

    return (
      searchTerm === "" ||
      policyData.policyNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      policyData.patient.toLowerCase().includes(searchTerm.toLowerCase()) ||
      policyData.insurer.toLowerCase().includes(searchTerm.toLowerCase()) ||
      policyData.policyId.toString().includes(searchTerm)
    );
  });

  const getStatusBadge = (status: number) => {
    const statusMap: { [key: number]: { label: string; variant: "success" | "warning" | "error" | "info" } } = {
      0: { label: "Pending", variant: "warning" },
      1: { label: "Active", variant: "success" },
      2: { label: "Expired", variant: "error" },
      3: { label: "Cancelled", variant: "error" },
    };
    const s = statusMap[status] || { label: "Unknown", variant: "info" };
    return <Badge variant={s.variant}>{s.label}</Badge>;
  };

  return (
    <DashboardLayout
      role="auditor"
      title="All Policies"
      subtitle="Read-only view of all insurance policies"
    >
      {/* Info Banner */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6 bg-gray-50 border border-gray-200 rounded-xl p-4 flex items-center gap-3"
      >
        <Info className="w-5 h-5 text-gray-500" />
        <p className="text-sm text-gray-600">
          You are viewing policies in <strong>read-only auditor mode</strong>. All data is live from the blockchain.
        </p>
      </motion.div>

      {/* Search */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="flex-1">
          <Input
            placeholder="Search by policy number, ID, patient, or insurer..."
            leftIcon={<Search className="w-4 h-4" />}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Policies Table */}
      <Card variant="elevated" padding="none">
        <div className="p-4 border-b border-gray-100 flex justify-between items-center">
          <h2 className="font-semibold text-gray-900">
            All Policies ({filteredPolicies?.length || 0})
          </h2>
        </div>

        {isLoading ? (
          <div className="p-8 text-center">
            <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-gray-500 mt-3">Loading policies...</p>
          </div>
        ) : filteredPolicies && filteredPolicies.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Policy ID</TableHead>
                <TableHead>Policy Number</TableHead>
                <TableHead>Patient</TableHead>
                <TableHead>Insurer</TableHead>
                <TableHead>Coverage</TableHead>
                <TableHead>Max Coverage</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>View</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredPolicies.map((policy, index) => {
                if (!policy.result) return null;
                const policyData = policy.result as {
                  policyId: bigint;
                  policyNumber: string;
                  patient: string;
                  insurer: string;
                  coverageType: number;
                  maxCoverage: bigint;
                  usedCoverage: bigint;
                  status: number;
                };

                return (
                  <TableRow key={index}>
                    <TableCell className="font-medium">
                      #{policyData.policyId.toString()}
                    </TableCell>
                    <TableCell>{policyData.policyNumber}</TableCell>
                    <TableCell className="font-mono text-sm">
                      {shortenAddress(policyData.patient)}
                    </TableCell>
                    <TableCell className="font-mono text-sm">
                      {shortenAddress(policyData.insurer)}
                    </TableCell>
                    <TableCell>
                      <Badge variant="info">
                        {COVERAGE_TYPES[policyData.coverageType]}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-medium">
                      {formatUSDC(policyData.maxCoverage)}
                    </TableCell>
                    <TableCell>{getStatusBadge(policyData.status)}</TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedPolicy(policyData)}
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        ) : (
          <div className="p-8 text-center">
            <Shield className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">No policies found</p>
          </div>
        )}
      </Card>

      {/* Policy Detail Modal */}
      <Modal
        isOpen={!!selectedPolicy}
        onClose={() => setSelectedPolicy(null)}
        title={`Policy #${selectedPolicy?.policyId?.toString()}`}
        size="lg"
      >
        {selectedPolicy && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-500">Policy Number</p>
                <p className="font-medium">{selectedPolicy.policyNumber}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Status</p>
                {getStatusBadge(selectedPolicy.status)}
              </div>
              <div>
                <p className="text-sm text-gray-500">Patient</p>
                <p className="font-mono text-sm">{selectedPolicy.patient}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Insurer</p>
                <p className="font-mono text-sm">{selectedPolicy.insurer}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Coverage Type</p>
                <Badge variant="info">
                  {COVERAGE_TYPES[selectedPolicy.coverageType]}
                </Badge>
              </div>
              <div>
                <p className="text-sm text-gray-500">Max Coverage</p>
                <p className="font-medium">{formatUSDC(selectedPolicy.maxCoverage)}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Used Coverage</p>
                <p className="font-medium">{formatUSDC(selectedPolicy.usedCoverage)}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Remaining</p>
                <p className="font-medium text-success-600">
                  {formatUSDC(selectedPolicy.maxCoverage - selectedPolicy.usedCoverage)}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Deductible</p>
                <p className="font-medium">{formatUSDC(selectedPolicy.deductible)}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Copay</p>
                <p className="font-medium">{selectedPolicy.copayPercentage?.toString() || 0}%</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Start Date</p>
                <p className="font-medium">{formatDate(selectedPolicy.startDate)}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">End Date</p>
                <p className="font-medium">{formatDate(selectedPolicy.endDate)}</p>
              </div>
            </div>

            {selectedPolicy.coveredProcedures?.length > 0 && (
              <div>
                <p className="text-sm text-gray-500 mb-2">Covered Procedures</p>
                <div className="flex flex-wrap gap-2">
                  {selectedPolicy.coveredProcedures.map((proc: string, i: number) => (
                    <Badge key={i} variant="secondary">{proc}</Badge>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end pt-4 border-t">
              <Button variant="ghost" onClick={() => setSelectedPolicy(null)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
}
