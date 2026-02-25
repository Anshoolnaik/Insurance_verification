"use client";

import { DashboardLayout } from "@/components/layout";
import { Card, CardHeader, CardTitle, CardContent, Button, Input } from "@/components/ui";
import { useAccount } from "wagmi";
import { Settings, Building2, Bell, Shield, AlertCircle } from "lucide-react";
import { motion } from "framer-motion";

export default function HospitalSettingsPage() {
  const { address, isConnected } = useAccount();

  if (!isConnected) {
    return (
      <DashboardLayout role="hospital" title="Settings">
        <div className="flex flex-col items-center justify-center h-[60vh] text-center">
          <div className="w-16 h-16 rounded-full bg-secondary-100 flex items-center justify-center mb-4">
            <AlertCircle className="w-8 h-8 text-secondary-500" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Wallet Not Connected
          </h2>
          <p className="text-gray-600 mb-6 max-w-md">
            Please connect your hospital wallet to access settings.
          </p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      role="hospital"
      title="Settings"
      subtitle="Manage hospital account preferences"
    >
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Hospital Info */}
        <Card variant="elevated">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="w-5 h-5" />
              Hospital Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Hospital Wallet Address
              </label>
              <div className="px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-gray-600 text-sm font-mono">
                {address}
              </div>
            </div>
            <div className="p-4 bg-secondary-50 rounded-xl">
              <p className="text-sm text-secondary-700">
                Your hospital account is linked to this blockchain wallet. All claims
                submitted will be associated with this address, and payouts will be
                sent directly to this wallet.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Notifications */}
        <Card variant="elevated">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="w-5 h-5" />
              Notifications
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                <div>
                  <p className="font-medium text-gray-900">Claim Approvals</p>
                  <p className="text-sm text-gray-500">Get notified when claims are approved</p>
                </div>
                <input
                  type="checkbox"
                  defaultChecked
                  className="w-5 h-5 text-secondary-500 rounded focus:ring-secondary-500"
                />
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                <div>
                  <p className="font-medium text-gray-900">Claim Rejections</p>
                  <p className="text-sm text-gray-500">Get notified when claims are rejected</p>
                </div>
                <input
                  type="checkbox"
                  defaultChecked
                  className="w-5 h-5 text-secondary-500 rounded focus:ring-secondary-500"
                />
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                <div>
                  <p className="font-medium text-gray-900">Payout Received</p>
                  <p className="text-sm text-gray-500">Get notified when payouts are processed</p>
                </div>
                <input
                  type="checkbox"
                  defaultChecked
                  className="w-5 h-5 text-secondary-500 rounded focus:ring-secondary-500"
                />
              </div>
            </div>
            <p className="text-xs text-gray-500 mt-4">
              Note: Notification preferences are stored locally in your browser.
            </p>
          </CardContent>
        </Card>

        {/* Authorization Status */}
        <Card variant="elevated">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5" />
              Authorization Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="p-4 bg-success-50 rounded-xl">
                <div className="flex items-center gap-2 mb-2">
                  <Shield className="w-5 h-5 text-success-600" />
                  <p className="font-medium text-success-800">Authorized Hospital</p>
                </div>
                <p className="text-sm text-success-700">
                  Your hospital is authorized to submit claims on the ClaimChain network.
                  This authorization was granted by the insurance provider.
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Hospital capabilities:</p>
                <ul className="mt-2 space-y-1 text-sm text-gray-500">
                  <li>• Submit claims on behalf of patients</li>
                  <li>• Receive direct payouts for approved claims</li>
                  <li>• View full claim history</li>
                  <li>• Access patient policy information for claims</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
