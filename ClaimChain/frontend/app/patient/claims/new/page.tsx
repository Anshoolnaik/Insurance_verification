"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { DashboardLayout } from "@/components/layout";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Button,
  Input,
  Select,
  Textarea,
  Badge,
} from "@/components/ui";
import { useAccount, useReadContract, useReadContracts, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { CONTRACT_ADDRESSES, POLICY_REGISTRY_ABI, CLAIM_PROCESSOR_ABI } from "@/lib/contracts";
import { parseUSDC, formatUSDC, COVERAGE_TYPES, PROCEDURE_CODES } from "@/lib/utils";
import {
  ArrowLeft,
  Upload,
  AlertCircle,
  CheckCircle,
  FileText,
  Info,
} from "lucide-react";
import Link from "next/link";
import toast from "react-hot-toast";
import { motion } from "framer-motion";

export default function NewClaimPage() {
  const router = useRouter();
  const { address } = useAccount();

  // Form state
  const [selectedPolicy, setSelectedPolicy] = useState("");
  const [procedureCode, setProcedureCode] = useState("");
  const [customProcedure, setCustomProcedure] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [documentHash, setDocumentHash] = useState("");
  const [isEmergency, setIsEmergency] = useState(false);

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
  const { data: allPolicies } = useReadContracts({
    contracts: allPolicyIds.map((id) => ({
      address: CONTRACT_ADDRESSES.policyRegistry,
      abi: POLICY_REGISTRY_ABI,
      functionName: "getPolicy",
      args: [id],
    })),
    query: { enabled: allPolicyIds.length > 0 },
  });

  // Contract write
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  // Get selected policy details
  const selectedPolicyData = allPolicies?.find((p) => {
    if (!p.result) return false;
    return (p.result as { policyId: bigint }).policyId.toString() === selectedPolicy;
  })?.result as {
    policyId: bigint;
    policyNumber: string;
    coverageType: number;
    maxCoverage: bigint;
    usedCoverage: bigint;
    deductible: bigint;
    copayPercentage: bigint;
    coveredProcedures: string[];
  } | undefined;

  // Active policies (status = 1)
  const activePolicies = allPolicies?.filter((p) => {
    if (!p.result) return false;
    return (p.result as { status: number }).status === 1;
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedPolicy || !amount || !description) {
      toast.error("Please fill in all required fields");
      return;
    }

    const finalProcedureCode = procedureCode === "custom" ? customProcedure : procedureCode;

    if (!finalProcedureCode) {
      toast.error("Please select or enter a procedure code");
      return;
    }

    try {
      writeContract({
        address: CONTRACT_ADDRESSES.claimProcessor,
        abi: CLAIM_PROCESSOR_ABI,
        functionName: "submitClaim",
        args: [
          BigInt(selectedPolicy),
          finalProcedureCode,
          description,
          parseUSDC(amount),
          documentHash || "QmNoDocumentProvided",
          isEmergency,
        ],
      });
    } catch (error) {
      console.error("Error submitting claim:", error);
      toast.error("Failed to submit claim");
    }
  };

  // Handle success
  if (isSuccess) {
    toast.success("Claim submitted successfully!");
    router.push("/patient/claims");
  }

  // Calculate estimated payout
  const estimatedPayout = (() => {
    if (!selectedPolicyData || !amount) return null;
    const amountValue = parseFloat(amount);
    const deductible = Number(selectedPolicyData.deductible) / 1_000_000;
    const copay = Number(selectedPolicyData.copayPercentage);

    const afterDeductible = Math.max(0, amountValue - deductible);
    const insurerShare = afterDeductible * ((100 - copay) / 100);

    return insurerShare;
  })();

  return (
    <DashboardLayout role="patient" title="Submit New Claim" subtitle="File a new insurance claim">
      <div className="max-w-3xl mx-auto">
        {/* Back Button */}
        <Link href="/patient/claims" className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6">
          <ArrowLeft className="w-4 h-4" />
          Back to Claims
        </Link>

        <form onSubmit={handleSubmit}>
          <Card variant="elevated">
            <CardHeader>
              <CardTitle>Claim Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Policy Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Select Policy *
                </label>
                <select
                  value={selectedPolicy}
                  onChange={(e) => setSelectedPolicy(e.target.value)}
                  className="block w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-gray-900 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 focus:outline-none"
                  required
                >
                  <option value="">Select a policy</option>
                  {activePolicies?.map((policy) => {
                    if (!policy.result) return null;
                    const p = policy.result as {
                      policyId: bigint;
                      policyNumber: string;
                      coverageType: number;
                    };
                    return (
                      <option key={p.policyId.toString()} value={p.policyId.toString()}>
                        {p.policyNumber} - {COVERAGE_TYPES[p.coverageType]}
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Policy Info Banner */}
              {selectedPolicyData && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  className="bg-primary-50 rounded-xl p-4"
                >
                  <div className="flex items-start gap-3">
                    <Info className="w-5 h-5 text-primary-500 flex-shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <p className="font-medium text-primary-800">Policy Details</p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-2 text-sm">
                        <div>
                          <p className="text-primary-600">Remaining Coverage</p>
                          <p className="font-semibold text-primary-900">
                            {formatUSDC(selectedPolicyData.maxCoverage - selectedPolicyData.usedCoverage)}
                          </p>
                        </div>
                        <div>
                          <p className="text-primary-600">Deductible</p>
                          <p className="font-semibold text-primary-900">
                            {formatUSDC(selectedPolicyData.deductible)}
                          </p>
                        </div>
                        <div>
                          <p className="text-primary-600">Copay</p>
                          <p className="font-semibold text-primary-900">
                            {selectedPolicyData.copayPercentage.toString()}%
                          </p>
                        </div>
                        <div>
                          <p className="text-primary-600">Coverage Type</p>
                          <p className="font-semibold text-primary-900">
                            {COVERAGE_TYPES[selectedPolicyData.coverageType]}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Procedure Code */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Procedure Code *
                </label>
                <select
                  value={procedureCode}
                  onChange={(e) => setProcedureCode(e.target.value)}
                  className="block w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-gray-900 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 focus:outline-none"
                  required
                >
                  <option value="">Select a procedure</option>
                  {PROCEDURE_CODES.map((proc) => (
                    <option key={proc.code} value={proc.code}>
                      {proc.code} - {proc.name}
                    </option>
                  ))}
                  <option value="custom">Enter Custom Code</option>
                </select>

                {procedureCode === "custom" && (
                  <Input
                    className="mt-3"
                    placeholder="Enter procedure code (e.g., 99213)"
                    value={customProcedure}
                    onChange={(e) => setCustomProcedure(e.target.value)}
                    required
                  />
                )}

                {/* Coverage check */}
                {selectedPolicyData && procedureCode && procedureCode !== "custom" && (
                  <div className="mt-2">
                    {selectedPolicyData.coveredProcedures.includes(procedureCode) ? (
                      <div className="flex items-center gap-2 text-success-600 text-sm">
                        <CheckCircle className="w-4 h-4" />
                        This procedure is covered by your policy
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 text-warning-600 text-sm">
                        <AlertCircle className="w-4 h-4" />
                        This procedure may not be covered by your policy
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Description */}
              <Textarea
                label="Description *"
                placeholder="Describe the medical service or treatment received..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                required
              />

              {/* Amount */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Claim Amount (USD) *"
                  type="number"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  min="0"
                  step="0.01"
                  required
                />

                {/* Estimated Payout */}
                {estimatedPayout !== null && amount && (
                  <div className="flex flex-col justify-end">
                    <p className="text-sm text-gray-500 mb-1">Estimated Payout</p>
                    <p className="text-2xl font-bold text-success-600">
                      {formatUSDC(parseUSDC(estimatedPayout.toFixed(2)))}
                    </p>
                    <p className="text-xs text-gray-500">After deductible and copay</p>
                  </div>
                )}
              </div>

              {/* Document Upload */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Supporting Documents (IPFS Hash)
                </label>
                <Input
                  placeholder="QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG"
                  value={documentHash}
                  onChange={(e) => setDocumentHash(e.target.value)}
                  leftIcon={<FileText className="w-4 h-4" />}
                  hint="Enter the IPFS hash of your uploaded documents"
                />
              </div>

              {/* Emergency Toggle */}
              <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-xl">
                <input
                  type="checkbox"
                  id="emergency"
                  checked={isEmergency}
                  onChange={(e) => setIsEmergency(e.target.checked)}
                  className="w-4 h-4 text-primary-500 rounded focus:ring-primary-500"
                />
                <label htmlFor="emergency" className="flex-1">
                  <span className="font-medium text-gray-900">Emergency Claim</span>
                  <p className="text-sm text-gray-500">
                    Mark this as an emergency for expedited processing
                  </p>
                </label>
                {isEmergency && (
                  <Badge variant="error">Emergency</Badge>
                )}
              </div>

              {/* Submit Button */}
              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                <Link href="/patient/claims">
                  <Button variant="ghost" type="button">Cancel</Button>
                </Link>
                <Button
                  type="submit"
                  isLoading={isPending || isConfirming}
                  leftIcon={<Upload className="w-4 h-4" />}
                >
                  {isPending ? "Confirming..." : isConfirming ? "Processing..." : "Submit Claim"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>
      </div>
    </DashboardLayout>
  );
}
