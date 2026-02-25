"use client";

import { useState } from "react";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { ConnectWalletModal } from "./ConnectWalletModal";
import { cn } from "@/lib/utils";

interface DashboardLayoutProps {
  children: React.ReactNode;
  role: "patient" | "hospital" | "insurer" | "auditor";
  title: string;
  subtitle?: string;
}

export function DashboardLayout({
  children,
  role,
  title,
  subtitle,
}: DashboardLayoutProps) {
  const [showConnectModal, setShowConnectModal] = useState(false);

  return (
    <div className="min-h-screen bg-background-light">
      <Sidebar role={role} />

      <div className="ml-64 transition-all duration-300">
        <Header
          title={title}
          subtitle={subtitle}
          onConnectWallet={() => setShowConnectModal(true)}
        />

        <main className="p-6">{children}</main>
      </div>

      <ConnectWalletModal
        isOpen={showConnectModal}
        onClose={() => setShowConnectModal(false)}
      />
    </div>
  );
}
