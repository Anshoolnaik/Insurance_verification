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
  Textarea,
} from "@/components/ui";
import { useReadContract, useReadContracts, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { CONTRACT_ADDRESSES, CLAIM_PROCESSOR_ABI, POLICY_REGISTRY_ABI } from "@/lib/contracts";
import {
  formatUSDC,
  formatDateTime,
  CLAIM_STATUS,
  REJECTION_REASONS,
  getStatusColor,
  shortenAddress,
  parseUSDC,
} from "@/lib/utils";
import { Search, CheckCircle, XCircle, Eye, AlertTriangle, Clock } from "lucide-react";
import toast from "react-hot-toast";

export default function InsurerClaimsPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("pending");
  const [selectedClaim, setSelectedClaim] = useState<any>(null);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [approveAmount, setApproveAmount] = useState("");
  const [rejectReason, setRejectReason] = useState("1");
  const [rejectNote, setRejectNote] = useState("");

  // Get total claims count
  const { data: totalClaims } = useReadContract({
    address: CONTRACT_ADDRESSES.claimProcessor,
    abi: CLAIM_PROCESSOR_ABI,
    functionName: "getTotalClaims",
  });

  // Generate claim IDs to fetch (last 50)
  const claimCount = totalClaims ? Number(totalClaims) : 0;
  const claimIdsToFetch = Array.from(
    { length: Math.min(claimCount, 50) },
    (_, i) => BigInt(claimCount - i)
  );

  // Get all claims details
  const { data: allClaims, isLoading, refetch } = useReadContracts({
    contracts: claimIdsToFetch.map((id) => ({
      address: CONTRACT_ADDRESSES.claimProcessor,
      abi: CLAIM_PROCESSOR_ABI,
      functionName: "getClaim",
      args: [id],
    })),
    query: { enabled: claimCount > 0 },
  });

  // Contract write functions
  const { writeContract: approveWrite, data: approveHash, isPending: isApproving } = useWriteContract();
  const { writeContract: rejectWrite, data: rejectHash, isPending: isRejecting } = useWriteContract();
  const { writeContract: payoutWrite, data: payoutHash, isPending: isProcessingPayout } = useWriteContract();

  const { isSuccess: approveSuccess } = useWaitForTransactionReceipt({ hash: approveHash });
  const { isSuccess: rejectSuccess } = useWaitForTransactionReceipt({ hash: rejectHash });
  const { isSuccess: payoutSuccess } = useWaitForTransactionReceipt({ hash: payoutHash });

  // Handle success
  if (approveSuccess || rejectSuccess || payoutSuccess) {
    refetch();
    setShowApproveModal(false);
    setShowRejectModal(false);
    setSelectedClaim(null);
  }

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
    let matchesStatus = true;
    if (statusFilter === "pending") {
      matchesStatus = [0, 1].includes(claimData.status);
    } else if (statusFilter !== "all") {
      matchesStatus = claimData.status.toString() === statusFilter;
    }

    // Search filter
    const matchesSearch =
      searchTerm === "" ||
      claimData.claimId.toString().includes(searchTerm) ||
      claimData.procedureCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
      claimData.patient.toLowerCase().includes(searchTerm.toLowerCase());

    return matchesSearch && matchesStatus;
  });

  const handleApprove = () => {
    if (!selectedClaim || !approveAmount) return;

    approveWrite({
      address: CONTRACT_ADDRESSES.claimProcessor,
      abi: CLAIM_PROCESSOR_ABI,
      functionName: "approveClaim",
      args: [selectedClaim.claimId, parseUSDC(approveAmount)],
    });
    toast.success("Approving claim...");
  };

  const handleReject = () => {
    if (!selectedClaim) return;

    rejectWrite({
      address: CONTRACT_ADDRESSES.claimProcessor,
      abi: CLAIM_PROCESSOR_ABI,
      functionName: "rejectClaim",
      args: [selectedClaim.claimId, parseInt(rejectReason), rejectNote],
    });
    toast.success("Rejecting claim...");
  };

  const handleProcessPayout = (claimId: bigint) => {
    payoutWrite({
      address: CONTRACT_ADDRESSES.claimProcessor,
      abi: CLAIM_PROCESSOR_ABI,
      functionName: "processPayout",
      args: [claimId],
    });
    toast.success("Processing payout...");
  };

  return (
    <DashboardLayout
      role="insurer"
      title="Review Claims"
      subtitle="Approve, reject, and process insurance claims"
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
            { value: "pending", label: "Pending Review" },
            { value: "all", label: "All Claims" },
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
            {statusFilter === "pending" ? "Pending Claims" : "All Claims"} ({filteredClaims?.length || 0})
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
                <TableHead>Patient</TableHead>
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
                  patient: string;
                  hospital: string;
                  procedureCode: string;
                  description: string;
                  claimAmount: bigint;
                  approvedAmount: bigint;
                  status: number;
                  submissionDate: bigint;
                  isEmergency: boolean;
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
                    <TableCell className="font-medium">
                      {formatUSDC(claimData.claimAmount)}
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
                      <div className="flex items-center gap-2">
                        {/* View */}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedClaim(claimData)}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>

                        {/* Actions based on status */}
                        {[0, 1].includes(claimData.status) && (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setSelectedClaim(claimData);
                                setApproveAmount((Number(claimData.claimAmount) / 1_000_000).toString());
                                setShowApproveModal(true);
                              }}
                              className="text-success-600 hover:bg-success-50"
                            >
                              <CheckCircle className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setSelectedClaim(claimData);
                                setShowRejectModal(true);
                              }}
                              className="text-error-600 hover:bg-error-50"
                            >
                              <XCircle className="w-4 h-4" />
                            </Button>
                          </>
                        )}

                        {/* Process Payout for approved claims */}
                        {claimData.status === 2 && (
                          <Button
                            size="sm"
                            onClick={() => handleProcessPayout(claimData.claimId)}
                            isLoading={isProcessingPayout}
                          >
                            Pay
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        ) : (
          <div className="p-8 text-center">
            <Clock className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">No claims found</p>
          </div>
        )}
      </Card>

      {/* Approve Modal */}
      <Modal
        isOpen={showApproveModal}
        onClose={() => setShowApproveModal(false)}
        title="Approve Claim"
        size="sm"
      >
        <div className="space-y-4">
          <div className="p-3 bg-success-50 rounded-xl">
            <p className="text-sm text-success-700">
              Approving Claim #{selectedClaim?.claimId?.toString()}
            </p>
          </div>

          <Input
            label="Approved Amount (USD)"
            type="number"
            value={approveAmount}
            onChange={(e) => setApproveAmount(e.target.value)}
            hint={`Original claim: ${selectedClaim ? formatUSDC(selectedClaim.claimAmount) : "$0.00"}`}
          />

          <div className="flex justify-end gap-3 pt-4">
            <Button variant="ghost" onClick={() => setShowApproveModal(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleApprove}
              isLoading={isApproving}
              leftIcon={<CheckCircle className="w-4 h-4" />}
            >
              Approve
            </Button>
          </div>
        </div>
      </Modal>

      {/* Reject Modal */}
      <Modal
        isOpen={showRejectModal}
        onClose={() => setShowRejectModal(false)}
        title="Reject Claim"
        size="md"
      >
        <div className="space-y-4">
          <div className="p-3 bg-error-50 rounded-xl flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-error-500 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-error-700">
              You are about to reject Claim #{selectedClaim?.claimId?.toString()}. This action
              can be disputed by the patient.
            </p>
          </div>

          <Select
            label="Rejection Reason"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            options={REJECTION_REASONS.slice(1).map((reason, index) => ({
              value: (index + 1).toString(),
              label: reason,
            }))}
          />

          <Textarea
            label="Additional Notes"
            placeholder="Provide additional context for the rejection..."
            value={rejectNote}
            onChange={(e) => setRejectNote(e.target.value)}
            rows={3}
          />

          <div className="flex justify-end gap-3 pt-4">
            <Button variant="ghost" onClick={() => setShowRejectModal(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={handleReject}
              isLoading={isRejecting}
              leftIcon={<XCircle className="w-4 h-4" />}
            >
              Reject Claim
            </Button>
          </div>
        </div>
      </Modal>

      {/* Claim Detail Modal */}
      <Modal
        isOpen={!!selectedClaim && !showApproveModal && !showRejectModal}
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
                <p className="text-sm text-gray-500">Submitted</p>
                <p className="font-medium">{formatDateTime(selectedClaim.submissionDate)}</p>
              </div>
            </div>

            <div>
              <p className="text-sm text-gray-500 mb-1">Description</p>
              <p className="text-gray-900">{selectedClaim.description}</p>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t">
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
