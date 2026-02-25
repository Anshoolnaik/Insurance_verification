"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { DashboardLayout } from "@/components/layout";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Button,
  Input,
} from "@/components/ui";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { CONTRACT_ADDRESSES, POLICY_REGISTRY_ABI } from "@/lib/contracts";
import {
  ArrowLeft,
  User,
  Hash,
  CheckCircle,
  AlertCircle,
} from "lucide-react";
import Link from "next/link";
import toast from "react-hot-toast";
import { motion } from "framer-motion";

export default function PatientRegisterPage() {
  const router = useRouter();
  const { address, isConnected } = useAccount();

  // Form state
  const [patientId, setPatientId] = useState("");
  const [name, setName] = useState("");

  // Check if patient is already registered
  const { data: isRegistered, refetch: refetchRegistration } = useReadContract({
    address: CONTRACT_ADDRESSES.policyRegistry,
    abi: POLICY_REGISTRY_ABI,
    functionName: "isPatientRegistered",
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  });

  // Contract write
  const { writeContract, data: hash, isPending, error } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!patientId.trim() || !name.trim()) {
      toast.error("Please fill in all required fields");
      return;
    }

    if (!address) {
      toast.error("Please connect your wallet first");
      return;
    }

    try {
      writeContract({
        address: CONTRACT_ADDRESSES.policyRegistry,
        abi: POLICY_REGISTRY_ABI,
        functionName: "registerPatient",
        args: [patientId.trim(), name.trim()],
      });
    } catch (error) {
      console.error("Error registering patient:", error);
      toast.error("Failed to register patient");
    }
  };

  // Handle success
  useEffect(() => {
    if (isSuccess) {
      toast.success("Registration successful!");
      refetchRegistration();
      router.push("/patient");
    }
  }, [isSuccess, router, refetchRegistration]);

  // Handle error
  useEffect(() => {
    if (error) {
      console.error("Registration error:", error);
      toast.error("Registration failed. Please try again.");
    }
  }, [error]);

  // Redirect if already registered
  useEffect(() => {
    if (isRegistered) {
      toast.success("You are already registered!");
      router.push("/patient");
    }
  }, [isRegistered, router]);

  if (!isConnected) {
    return (
      <DashboardLayout role="patient" title="Patient Registration">
        <div className="flex flex-col items-center justify-center h-[60vh] text-center">
          <div className="w-16 h-16 rounded-full bg-primary-100 flex items-center justify-center mb-4">
            <AlertCircle className="w-8 h-8 text-primary-500" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Wallet Not Connected
          </h2>
          <p className="text-gray-600 mb-6 max-w-md">
            Please connect your wallet to register as a patient.
          </p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="patient" title="Patient Registration" subtitle="Create your patient profile">
      <div className="max-w-xl mx-auto">
        {/* Back Button */}
        <Link href="/patient" className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6">
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>

        <form onSubmit={handleSubmit}>
          <Card variant="elevated">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="w-5 h-5" />
                Register as Patient
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Info Banner */}
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-primary-50 rounded-xl p-4"
              >
                <div className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-primary-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-primary-800">Why Register?</p>
                    <p className="text-sm text-primary-600 mt-1">
                      Registration allows you to submit insurance claims, view your policies,
                      and track your claim history on the blockchain.
                    </p>
                  </div>
                </div>
              </motion.div>

              {/* Wallet Address Display */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Wallet Address
                </label>
                <div className="px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-gray-600 text-sm font-mono truncate">
                  {address}
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Your registration will be linked to this wallet address
                </p>
              </div>

              {/* Patient ID */}
              <Input
                label="Patient ID *"
                placeholder="Enter your patient ID (e.g., PAT-12345)"
                value={patientId}
                onChange={(e) => setPatientId(e.target.value)}
                leftIcon={<Hash className="w-4 h-4" />}
                hint="This should match your healthcare provider's patient ID"
                required
              />

              {/* Name */}
              <Input
                label="Full Name *"
                placeholder="Enter your full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                leftIcon={<User className="w-4 h-4" />}
                required
              />

              {/* Submit Button */}
              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                <Link href="/patient">
                  <Button variant="ghost" type="button">Cancel</Button>
                </Link>
                <Button
                  type="submit"
                  isLoading={isPending || isConfirming}
                  leftIcon={<CheckCircle className="w-4 h-4" />}
                >
                  {isPending ? "Confirming..." : isConfirming ? "Processing..." : "Register"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>

        {/* Additional Info */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="mt-6 text-center text-sm text-gray-500"
        >
          <p>
            By registering, your information will be stored on the blockchain.
          </p>
          <p className="mt-1">
            This ensures transparency and security for all your insurance claims.
          </p>
        </motion.div>
      </div>
    </DashboardLayout>
  );
}
