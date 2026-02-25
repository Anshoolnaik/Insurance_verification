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
import { Search, Eye, FileText, AlertCircle } from "lucide-react";

export default function HospitalHistoryPage() {
  const { address, isConnected } = useAccount();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedClaim, setSelectedClaim] = useState<any>(null);

  // Get hospital claims
  const { data: claimIds, isLoading: isLoadingIds } = useReadContract({
    address: CONTRACT_ADDRESSES.claimProcessor,
    abi: CLAIM_PROCESSOR_ABI,
    functionName: "getHospitalClaims",
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  });

  // Get all claims details
  const allClaimIds = (claimIds as bigint[]) || [];
  const { data: allClaims, isLoading: isLoadingClaims } = useReadContracts({
    contracts: allClaimIds.map((id) => ({
      address: CONTRACT_ADDRESSES.claimProcessor,
      abi: CLAIM_PROCESSOR_ABI,
      functionName: "getClaim",
      args: [id],
    })),
    query: { enabled: allClaimIds.length > 0 },
  });

  const isLoading = isLoadingIds || isLoadingClaims;

  // Filter claims
  const filteredClaims = allClaims?.filter((claim) => {
    if (!claim.result) return false;
    const claimData = claim.result as {
      claimId: bigint;
      procedureCode: string;
      description: string;
      status: number;
      patient: string;
    };

    // Status filter
    const matchesStatus =
      statusFilter === "all" || claimData.status.toString() === statusFilter;

    // Search filter
    const matchesSearch =
      searchTerm === "" ||
      claimData.claimId.toString().includes(searchTerm) ||
      claimData.procedureCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
      claimData.patient.toLowerCase().includes(searchTerm.toLowerCase());

    return matchesSearch && matchesStatus;
  });

  if (!isConnected) {
    return (
      <DashboardLayout role="hospital" title="Claim History">
        <div className="flex flex-col items-center justify-center h-[60vh] text-center">
          <div className="w-16 h-16 rounded-full bg-secondary-100 flex items-center justify-center mb-4">
            <AlertCircle className="w-8 h-8 text-secondary-500" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Wallet Not Connected
          </h2>
          <p className="text-gray-600 mb-6 max-w-md">
            Please connect your hospital wallet to view claim history.
          </p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      role="hospital"
      title="Claim History"
      subtitle="View all submitted claims and their status"
    >
      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="flex-1">
          <Input
            placeholder="Search by claim ID, procedure, or patient..."
            leftIcon={<Search className="w-4 h-4" />}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <Select
          options={[
            { value: "all", label: "All Status" },
            { value: "0", label: "Submitted" },
            { value: "1", label: "Under Review" },
            { value: "2", label: "Approved" },
            { value: "3", label: "Rejected" },
            { value: "4", label: "Paid" },
          ]}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        />
      </div>

      {/* Claims Table */}
      <Card variant="elevated" padding="none">
        <div className="p-4 border-b border-gray-100 flex justify-between items-center">
          <h2 className="font-semibold text-gray-900">
            Submitted Claims ({filteredClaims?.length || 0})
          </h2>
        </div>

        {isLoading ? (
          <div className="p-8 text-center">
            <div className="w-8 h-8 border-2 border-secondary-500 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-gray-500 mt-3">Loading claims...</p>
          </div>
        ) : filteredClaims && filteredClaims.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Claim ID</TableHead>
                <TableHead>Patient</TableHead>
                <TableHead>Procedure</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredClaims.reverse().map((claim, index) => {
                if (!claim.result) return null;
                const claimData = claim.result as {
                  claimId: bigint;
                  policyId: bigint;
                  patient: string;
                  procedureCode: string;
                  description: string;
                  claimAmount: bigint;
                  approvedAmount: bigint;
                  status: number;
                  submissionDate: bigint;
                  isEmergency: boolean;
                  rejectionReason: number;
                  rejectionNote: string;
                };

                return (
                  <TableRow key={index}>
                    <TableCell>
                      <span className="font-medium">#{claimData.claimId.toString()}</span>
                      {claimData.isEmergency && (
                        <Badge variant="error" size="sm" className="ml-2">
                          Emergency
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="font-mono text-sm">
                      {shortenAddress(claimData.patient)}
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium">{claimData.procedureCode}</p>
                        <p className="text-xs text-gray-500 truncate max-w-[150px]">
                          {claimData.description}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium">{formatUSDC(claimData.claimAmount)}</p>
                        {claimData.status === 4 && (
                          <p className="text-xs text-success-600">
                            Paid: {formatUSDC(claimData.approvedAmount)}
                          </p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(claimData.status)}>
                        {CLAIM_STATUS[claimData.status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-gray-500 text-sm">
                      {formatDateTime(claimData.submissionDate)}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedClaim(claimData)}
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
            <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">No claims found</p>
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
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-500">Patient</p>
                <p className="font-mono text-sm">{shortenAddress(selectedClaim.patient)}</p>
              </div>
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
              <div>
                <p className="text-sm text-gray-500">Approved Amount</p>
                <p className="font-medium">
                  {selectedClaim.approvedAmount > 0
                    ? formatUSDC(selectedClaim.approvedAmount)
                    : "-"}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Submitted</p>
                <p className="font-medium">{formatDateTime(selectedClaim.submissionDate)}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Emergency</p>
                <p className="font-medium">{selectedClaim.isEmergency ? "Yes" : "No"}</p>
              </div>
            </div>

            <div>
              <p className="text-sm text-gray-500 mb-1">Description</p>
              <p className="text-gray-900">{selectedClaim.description}</p>
            </div>

            {selectedClaim.status === 3 && (
              <div className="p-3 bg-error-50 rounded-xl">
                <p className="text-sm font-medium text-error-800">Rejection Reason</p>
                <p className="text-sm text-error-700">
                  {REJECTION_REASONS[selectedClaim.rejectionReason]}
                </p>
                {selectedClaim.rejectionNote && (
                  <p className="text-sm text-error-600 mt-1">
                    Note: {selectedClaim.rejectionNote}
                  </p>
                )}
              </div>
            )}

            <div className="flex justify-end pt-4 border-t">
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
