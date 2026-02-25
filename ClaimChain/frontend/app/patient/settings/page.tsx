"use client";

import { DashboardLayout } from "@/components/layout";
import { Card, CardHeader, CardTitle, CardContent, Button, Input } from "@/components/ui";
import { useAccount } from "wagmi";
import { Settings, User, Bell, Shield, AlertCircle } from "lucide-react";
import { motion } from "framer-motion";

export default function PatientSettingsPage() {
  const { address, isConnected } = useAccount();

  if (!isConnected) {
    return (
      <DashboardLayout role="patient" title="Settings">
        <div className="flex flex-col items-center justify-center h-[60vh] text-center">
          <div className="w-16 h-16 rounded-full bg-primary-100 flex items-center justify-center mb-4">
            <AlertCircle className="w-8 h-8 text-primary-500" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Wallet Not Connected
          </h2>
          <p className="text-gray-600 mb-6 max-w-md">
            Please connect your wallet to access settings.
          </p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      role="patient"
      title="Settings"
      subtitle="Manage your account preferences"
    >
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Account Info */}
        <Card variant="elevated">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="w-5 h-5" />
              Account Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Wallet Address
              </label>
              <div className="px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-gray-600 text-sm font-mono">
                {address}
              </div>
            </div>
            <div className="p-4 bg-primary-50 rounded-xl">
              <p className="text-sm text-primary-700">
                Your account is linked to your blockchain wallet. All your insurance
                data is securely stored on the blockchain and associated with this address.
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
                  <p className="font-medium text-gray-900">Claim Status Updates</p>
                  <p className="text-sm text-gray-500">Get notified when your claim status changes</p>
                </div>
                <input
                  type="checkbox"
                  defaultChecked
                  className="w-5 h-5 text-primary-500 rounded focus:ring-primary-500"
                />
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                <div>
                  <p className="font-medium text-gray-900">Policy Reminders</p>
                  <p className="text-sm text-gray-500">Receive reminders before policy expiration</p>
                </div>
                <input
                  type="checkbox"
                  defaultChecked
                  className="w-5 h-5 text-primary-500 rounded focus:ring-primary-500"
                />
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                <div>
                  <p className="font-medium text-gray-900">Payment Notifications</p>
                  <p className="text-sm text-gray-500">Get notified when you receive a payout</p>
                </div>
                <input
                  type="checkbox"
                  defaultChecked
                  className="w-5 h-5 text-primary-500 rounded focus:ring-primary-500"
                />
              </div>
            </div>
            <p className="text-xs text-gray-500 mt-4">
              Note: Notification preferences are stored locally in your browser.
            </p>
          </CardContent>
        </Card>

        {/* Security */}
        <Card variant="elevated">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5" />
              Security
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="p-4 bg-success-50 rounded-xl">
                <div className="flex items-center gap-2 mb-2">
                  <Shield className="w-5 h-5 text-success-600" />
                  <p className="font-medium text-success-800">Blockchain Secured</p>
                </div>
                <p className="text-sm text-success-700">
                  Your data is secured by blockchain technology. All transactions
                  are immutable and transparent.
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">
                  To ensure the security of your account:
                </p>
                <ul className="mt-2 space-y-1 text-sm text-gray-500">
                  <li>• Never share your wallet's private key</li>
                  <li>• Always verify transaction details before signing</li>
                  <li>• Use a hardware wallet for added security</li>
                  <li>• Keep your wallet software updated</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
