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
  Select,
  Modal,
} from "@/components/ui";
import { useAccount, useReadContract, useReadContracts } from "wagmi";
import { CONTRACT_ADDRESSES, CLAIM_PROCESSOR_ABI } from "@/lib/contracts";
import {
  formatUSDC,
  formatDateTime,
  CLAIM_STATUS,
  REJECTION_REASONS,
  getStatusColor,
  shortenAddress,
} from "@/lib/utils";
import { Plus, Search, Filter, Eye, AlertTriangle } from "lucide-react";
import Link from "next/link";
import { motion } from "framer-motion";

export default function PatientClaimsPage() {
  const { address } = useAccount();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedClaim, setSelectedClaim] = useState<any>(null);

  // Get patient claims
  const { data: claimIds } = useReadContract({
    address: CONTRACT_ADDRESSES.claimProcessor,
    abi: CLAIM_PROCESSOR_ABI,
    functionName: "getPatientClaims",
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  });

  // Get all claims details
  const allClaimIds = (claimIds as bigint[]) || [];
  const { data: allClaims, isLoading } = useReadContracts({
    contracts: allClaimIds.map((id) => ({
      address: CONTRACT_ADDRESSES.claimProcessor,
      abi: CLAIM_PROCESSOR_ABI,
      functionName: "getClaim",
      args: [id],
    })),
    query: { enabled: allClaimIds.length > 0 },
  });

  // Filter claims
  const filteredClaims = allClaims?.filter((claim) => {
    if (!claim.result) return false;
    const claimData = claim.result as {
      claimId: bigint;
      procedureCode: string;
      description: string;
      status: number;
    };

    // Search filter
    const matchesSearch =
      searchTerm === "" ||
      claimData.claimId.toString().includes(searchTerm) ||
      claimData.procedureCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
      claimData.description.toLowerCase().includes(searchTerm.toLowerCase());

    // Status filter
    const matchesStatus =
      statusFilter === "all" || claimData.status.toString() === statusFilter;

    return matchesSearch && matchesStatus;
  });

  return (
    <DashboardLayout role="patient" title="My Claims" subtitle="View and manage your insurance claims">
      {/* Actions Bar */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="flex-1">
          <Input
            placeholder="Search by claim ID, procedure, or description..."
            leftIcon={<Search className="w-4 h-4" />}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex gap-3">
          <Select
            options={[
              { value: "all", label: "All Status" },
              ...CLAIM_STATUS.map((status, index) => ({
                value: index.toString(),
                label: status,
              })),
            ]}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          />
          <Link href="/patient/claims/new">
            <Button leftIcon={<Plus className="w-4 h-4" />}>New Claim</Button>
          </Link>
        </div>
      </div>

      {/* Claims Table */}
      <Card variant="elevated" padding="none">
        <div className="p-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">
            All Claims ({filteredClaims?.length || 0})
          </h2>
        </div>

        {isLoading ? (
          <div className="p-8 text-center">
            <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-gray-500 mt-3">Loading claims...</p>
          </div>
        ) : filteredClaims && filteredClaims.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Claim ID</TableHead>
                <TableHead>Procedure</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredClaims.map((claim, index) => {
                if (!claim.result) return null;
                const claimData = claim.result as {
                  claimId: bigint;
                  policyId: bigint;
                  procedureCode: string;
                  description: string;
                  claimAmount: bigint;
                  approvedAmount: bigint;
                  status: number;
                  submissionDate: bigint;
                  processedDate: bigint;
                  rejectionReason: number;
                  rejectionNote: string;
                  documentHash: string;
                  isEmergency: boolean;
                  hospital: string;
                };

                return (
                  <TableRow key={index} onClick={() => setSelectedClaim(claimData)}>
                    <TableCell>
                      <span className="font-medium">
                        #{claimData.claimId.toString()}
                      </span>
                      {claimData.isEmergency && (
                        <Badge variant="error" size="sm" className="ml-2">
                          Emergency
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium">{claimData.procedureCode}</p>
                        <p className="text-xs text-gray-500 truncate max-w-[200px]">
                          {claimData.description}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium">{formatUSDC(claimData.claimAmount)}</p>
                        {claimData.status >= 2 && claimData.approvedAmount > 0 && (
                          <p className="text-xs text-success-600">
                            Approved: {formatUSDC(claimData.approvedAmount)}
                          </p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(claimData.status)}>
                        {CLAIM_STATUS[claimData.status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-gray-500">
                      {formatDateTime(claimData.submissionDate)}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        leftIcon={<Eye className="w-4 h-4" />}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedClaim(claimData);
                        }}
                      >
                        View
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        ) : (
          <div className="p-8 text-center">
            <Filter className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">No claims found</p>
            <Link href="/patient/claims/new">
              <Button size="sm" className="mt-3">
                Submit Your First Claim
              </Button>
            </Link>
          </div>
        )}
      </Card>

      {/* Claim Detail Modal */}
      <Modal
        isOpen={!!selectedClaim}
        onClose={() => setSelectedClaim(null)}
        title={`Claim #${selectedClaim?.claimId?.toString()}`}
        size="lg"
      >
        {selectedClaim && (
          <div className="space-y-4">
            {/* Status Banner */}
            {selectedClaim.status === 3 && (
              <div className="flex items-start gap-3 p-3 bg-error-50 rounded-xl">
                <AlertTriangle className="w-5 h-5 text-error-500 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-error-800">Claim Rejected</p>
                  <p className="text-sm text-error-600">
                    Reason: {REJECTION_REASONS[selectedClaim.rejectionReason]}
                  </p>
                  {selectedClaim.rejectionNote && (
                    <p className="text-sm text-error-600 mt-1">
                      Note: {selectedClaim.rejectionNote}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Details Grid */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-500">Status</p>
                <Badge className={getStatusColor(selectedClaim.status)}>
                  {CLAIM_STATUS[selectedClaim.status]}
                </Badge>
              </div>
              <div>
                <p className="text-sm text-gray-500">Policy ID</p>
                <p className="font-medium">#{selectedClaim.policyId?.toString()}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Procedure Code</p>
                <p className="font-medium">{selectedClaim.procedureCode}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Claimed Amount</p>
                <p className="font-medium">{formatUSDC(selectedClaim.claimAmount)}</p>
              </div>
              {selectedClaim.approvedAmount > 0 && (
                <div>
                  <p className="text-sm text-gray-500">Approved Amount</p>
                  <p className="font-medium text-success-600">
                    {formatUSDC(selectedClaim.approvedAmount)}
                  </p>
                </div>
              )}
              <div>
                <p className="text-sm text-gray-500">Submitted</p>
                <p className="font-medium">{formatDateTime(selectedClaim.submissionDate)}</p>
              </div>
              {selectedClaim.processedDate > 0 && (
                <div>
                  <p className="text-sm text-gray-500">Processed</p>
                  <p className="font-medium">{formatDateTime(selectedClaim.processedDate)}</p>
                </div>
              )}
              {selectedClaim.hospital !== "0x0000000000000000000000000000000000000000" && (
                <div>
                  <p className="text-sm text-gray-500">Hospital</p>
                  <p className="font-medium font-mono text-sm">
                    {shortenAddress(selectedClaim.hospital)}
                  </p>
                </div>
              )}
            </div>

            {/* Description */}
            <div>
              <p className="text-sm text-gray-500 mb-1">Description</p>
              <p className="text-gray-900">{selectedClaim.description}</p>
            </div>

            {/* Document Hash */}
            {selectedClaim.documentHash && (
              <div>
                <p className="text-sm text-gray-500 mb-1">Document Hash (IPFS)</p>
                <p className="font-mono text-sm text-gray-600 break-all">
                  {selectedClaim.documentHash}
                </p>
              </div>
            )}

            {/* Actions */}
            <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
              {selectedClaim.status === 3 && (
                <Button variant="outline">Dispute Claim</Button>
              )}
              <Button variant="ghost" onClick={() => setSelectedClaim(null)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
}
