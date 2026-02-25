"use client";

import { useState } from "react";
import { DashboardLayout } from "@/components/layout";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Button,
  Input,
  Modal,
} from "@/components/ui";
import { useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { CONTRACT_ADDRESSES, POLICY_REGISTRY_ABI } from "@/lib/contracts";
import { Building2, Plus, CheckCircle, AlertCircle } from "lucide-react";
import toast from "react-hot-toast";
import { motion } from "framer-motion";
import { isAddress } from "viem";

export default function InsurerHospitalsPage() {
  const [showAddModal, setShowAddModal] = useState(false);
  const [hospitalAddress, setHospitalAddress] = useState("");

  // Contract write
  const { writeContract, data: hash, isPending, error } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  const handleAddHospital = () => {
    if (!hospitalAddress || !isAddress(hospitalAddress)) {
      toast.error("Please enter a valid Ethereum address");
      return;
    }

    writeContract({
      address: CONTRACT_ADDRESSES.policyRegistry,
      abi: POLICY_REGISTRY_ABI,
      functionName: "addHospital",
      args: [hospitalAddress as `0x${string}`],
    });
  };

  if (isSuccess) {
    toast.success("Hospital added successfully!");
    setShowAddModal(false);
    setHospitalAddress("");
  }

  if (error) {
    toast.error("Failed to add hospital");
  }

  return (
    <DashboardLayout
      role="insurer"
      title="Manage Hospitals"
      subtitle="Add and manage authorized hospitals"
    >
      {/* Add Hospital Button */}
      <div className="flex justify-end mb-6">
        <Button
          leftIcon={<Plus className="w-4 h-4" />}
          onClick={() => setShowAddModal(true)}
        >
          Add Hospital
        </Button>
      </div>

      {/* Info Card */}
      <Card variant="elevated">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="w-5 h-5" />
            Authorized Hospitals
          </CardTitle>
        </CardHeader>
        <CardContent>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-12"
          >
            <Building2 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Hospital Management
            </h3>
            <p className="text-gray-500 max-w-md mx-auto mb-6">
              Add hospitals by their wallet address to authorize them to submit claims
              on behalf of patients. Authorized hospitals can submit claims directly
              and receive payouts.
            </p>
            <Button
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={() => setShowAddModal(true)}
            >
              Add First Hospital
            </Button>
          </motion.div>
        </CardContent>
      </Card>

      {/* How it Works */}
      <Card variant="bordered" className="mt-6">
        <CardHeader>
          <CardTitle>How Hospital Authorization Works</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="flex flex-col items-center text-center p-4">
              <div className="w-12 h-12 rounded-full bg-primary-100 flex items-center justify-center mb-3">
                <span className="text-primary-600 font-bold">1</span>
              </div>
              <h4 className="font-medium text-gray-900 mb-2">Add Hospital</h4>
              <p className="text-sm text-gray-500">
                Enter the hospital's Ethereum wallet address to authorize them
              </p>
            </div>
            <div className="flex flex-col items-center text-center p-4">
              <div className="w-12 h-12 rounded-full bg-primary-100 flex items-center justify-center mb-3">
                <span className="text-primary-600 font-bold">2</span>
              </div>
              <h4 className="font-medium text-gray-900 mb-2">Submit Claims</h4>
              <p className="text-sm text-gray-500">
                Authorized hospitals can submit claims on behalf of patients
              </p>
            </div>
            <div className="flex flex-col items-center text-center p-4">
              <div className="w-12 h-12 rounded-full bg-primary-100 flex items-center justify-center mb-3">
                <span className="text-primary-600 font-bold">3</span>
              </div>
              <h4 className="font-medium text-gray-900 mb-2">Receive Payouts</h4>
              <p className="text-sm text-gray-500">
                Approved claims are paid directly to the hospital's wallet
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Add Hospital Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Add Hospital"
        size="md"
      >
        <div className="space-y-4">
          <div className="p-3 bg-primary-50 rounded-xl flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-primary-500 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-primary-700">
              Adding a hospital will authorize them to submit claims on the blockchain.
              Make sure you have verified the hospital's identity.
            </p>
          </div>

          <Input
            label="Hospital Wallet Address"
            placeholder="0x..."
            value={hospitalAddress}
            onChange={(e) => setHospitalAddress(e.target.value)}
            hint="Enter the Ethereum address of the hospital"
          />

          <div className="flex justify-end gap-3 pt-4">
            <Button variant="ghost" onClick={() => setShowAddModal(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleAddHospital}
              isLoading={isPending || isConfirming}
              leftIcon={<CheckCircle className="w-4 h-4" />}
            >
              {isPending ? "Confirming..." : isConfirming ? "Processing..." : "Add Hospital"}
            </Button>
          </div>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
