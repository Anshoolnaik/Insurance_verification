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
  StatsCard,
} from "@/components/ui";
import { useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { CONTRACT_ADDRESSES, PAYOUT_MANAGER_ABI, MOCK_USDC_ABI } from "@/lib/contracts";
import { formatUSDC, parseUSDC } from "@/lib/utils";
import {
  DollarSign,
  TrendingUp,
  ArrowDownCircle,
  ArrowUpCircle,
  Wallet,
  RefreshCw,
} from "lucide-react";
import toast from "react-hot-toast";
import { motion } from "framer-motion";

export default function InsurerTreasuryPage() {
  const [depositAmount, setDepositAmount] = useState("");

  // Get treasury balance
  const { data: treasuryBalance, refetch: refetchBalance } = useReadContract({
    address: CONTRACT_ADDRESSES.payoutManager,
    abi: PAYOUT_MANAGER_ABI,
    functionName: "getBalance",
  });

  // Get treasury stats
  const { data: treasuryStats } = useReadContract({
    address: CONTRACT_ADDRESSES.payoutManager,
    abi: PAYOUT_MANAGER_ABI,
    functionName: "getTreasuryStats",
  });

  const treasury = treasuryStats as {
    totalDeposited: bigint;
    totalPaidOut: bigint;
    totalRefunded: bigint;
    payoutCount: bigint;
  } | undefined;

  // Approve USDC
  const { writeContract: approveWrite, data: approveHash, isPending: isApproving } = useWriteContract();
  const { isLoading: isApproveConfirming, isSuccess: approveSuccess } = useWaitForTransactionReceipt({ hash: approveHash });

  // Deposit to treasury
  const { writeContract: depositWrite, data: depositHash, isPending: isDepositing } = useWriteContract();
  const { isLoading: isDepositConfirming, isSuccess: depositSuccess } = useWaitForTransactionReceipt({ hash: depositHash });

  const handleDeposit = async () => {
    if (!depositAmount || parseFloat(depositAmount) <= 0) {
      toast.error("Please enter a valid amount");
      return;
    }

    const amount = parseUSDC(depositAmount);

    // First approve
    approveWrite({
      address: CONTRACT_ADDRESSES.mockUSDC,
      abi: MOCK_USDC_ABI,
      functionName: "approve",
      args: [CONTRACT_ADDRESSES.payoutManager, amount],
    });
  };

  // After approval, deposit
  if (approveSuccess && depositAmount) {
    const amount = parseUSDC(depositAmount);
    depositWrite({
      address: CONTRACT_ADDRESSES.payoutManager,
      abi: PAYOUT_MANAGER_ABI,
      functionName: "deposit",
      args: [amount],
    });
  }

  if (depositSuccess) {
    toast.success("Deposit successful!");
    setDepositAmount("");
    refetchBalance();
  }

  return (
    <DashboardLayout
      role="insurer"
      title="Treasury Management"
      subtitle="Manage insurance fund deposits and track payouts"
    >
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatsCard
          title="Current Balance"
          value={treasuryBalance ? formatUSDC(treasuryBalance as bigint) : "$0.00"}
          icon={Wallet}
          iconColor="text-primary-500"
          iconBgColor="bg-primary-50"
        />
        <StatsCard
          title="Total Deposited"
          value={treasury ? formatUSDC(treasury.totalDeposited) : "$0.00"}
          icon={ArrowDownCircle}
          iconColor="text-success-600"
          iconBgColor="bg-success-50"
        />
        <StatsCard
          title="Total Paid Out"
          value={treasury ? formatUSDC(treasury.totalPaidOut) : "$0.00"}
          icon={ArrowUpCircle}
          iconColor="text-error-500"
          iconBgColor="bg-error-50"
        />
        <StatsCard
          title="Total Payouts"
          value={treasury ? Number(treasury.payoutCount) : 0}
          icon={TrendingUp}
          iconColor="text-info-500"
          iconBgColor="bg-info-50"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Deposit Card */}
        <Card variant="elevated">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <DollarSign className="w-5 h-5" />
              Deposit Funds
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="p-4 bg-primary-50 rounded-xl">
                <p className="text-sm text-primary-700">
                  Deposit USDC to the treasury to fund claim payouts. Funds will be
                  used to pay approved insurance claims.
                </p>
              </div>

              <Input
                label="Deposit Amount (USDC)"
                type="number"
                placeholder="0.00"
                value={depositAmount}
                onChange={(e) => setDepositAmount(e.target.value)}
                leftIcon={<DollarSign className="w-4 h-4" />}
              />

              <Button
                className="w-full"
                onClick={handleDeposit}
                isLoading={isApproving || isApproveConfirming || isDepositing || isDepositConfirming}
                leftIcon={<ArrowDownCircle className="w-4 h-4" />}
              >
                {isApproving || isApproveConfirming
                  ? "Approving..."
                  : isDepositing || isDepositConfirming
                  ? "Depositing..."
                  : "Deposit to Treasury"}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Treasury Info */}
        <Card variant="elevated">
          <CardHeader>
            <CardTitle>Treasury Overview</CardTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => refetchBalance()}
              leftIcon={<RefreshCw className="w-4 h-4" />}
            >
              Refresh
            </Button>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Balance Progress */}
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-gray-500">Available Balance</span>
                  <span className="font-medium text-gray-900">
                    {treasuryBalance ? formatUSDC(treasuryBalance as bigint) : "$0.00"}
                  </span>
                </div>
                <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{
                      width: treasury && Number(treasury.totalDeposited) > 0
                        ? `${(Number(treasuryBalance || 0) / Number(treasury.totalDeposited)) * 100}%`
                        : "0%"
                    }}
                    className="h-full bg-primary-500 rounded-full"
                    transition={{ duration: 0.5 }}
                  />
                </div>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-2 gap-4 pt-4">
                <div className="p-3 bg-gray-50 rounded-xl">
                  <p className="text-xs text-gray-500">Net Inflow</p>
                  <p className="font-semibold text-gray-900">
                    {treasury
                      ? formatUSDC(treasury.totalDeposited - treasury.totalPaidOut)
                      : "$0.00"}
                  </p>
                </div>
                <div className="p-3 bg-gray-50 rounded-xl">
                  <p className="text-xs text-gray-500">Refunded</p>
                  <p className="font-semibold text-gray-900">
                    {treasury ? formatUSDC(treasury.totalRefunded) : "$0.00"}
                  </p>
                </div>
              </div>

              {/* Info */}
              <div className="pt-4 border-t border-gray-100">
                <p className="text-sm text-gray-500">
                  The treasury holds funds for paying out approved claims. Ensure
                  sufficient balance to process pending claims.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
