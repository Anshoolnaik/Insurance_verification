"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  FileText,
  Shield,
  Building2,
  Eye,
  Settings,
  HelpCircle,
  ChevronLeft,
  ChevronRight,
  LogOut,
} from "lucide-react";
import { useDisconnect } from "wagmi";
import { useState } from "react";

interface SidebarProps {
  role: "patient" | "hospital" | "insurer" | "auditor";
}

const roleConfig = {
  patient: {
    title: "Patient Portal",
    color: "bg-primary-500",
    links: [
      { href: "/patient", label: "Dashboard", icon: LayoutDashboard },
      { href: "/patient/claims", label: "My Claims", icon: FileText },
      { href: "/patient/policies", label: "My Policies", icon: Shield },
      { href: "/patient/settings", label: "Settings", icon: Settings },
    ],
  },
  hospital: {
    title: "Hospital Portal",
    color: "bg-secondary-500",
    links: [
      { href: "/hospital", label: "Dashboard", icon: LayoutDashboard },
      { href: "/hospital/claims", label: "Submit Claims", icon: FileText },
      { href: "/hospital/history", label: "Claim History", icon: FileText },
      { href: "/hospital/settings", label: "Settings", icon: Settings },
    ],
  },
  insurer: {
    title: "Insurer Admin",
    color: "bg-primary-600",
    links: [
      { href: "/insurer", label: "Dashboard", icon: LayoutDashboard },
      { href: "/insurer/claims", label: "Review Claims", icon: FileText },
      { href: "/insurer/policies", label: "Policies", icon: Shield },
      { href: "/insurer/hospitals", label: "Hospitals", icon: Building2 },
      { href: "/insurer/treasury", label: "Treasury", icon: Settings },
    ],
  },
  auditor: {
    title: "Auditor View",
    color: "bg-gray-700",
    links: [
      { href: "/auditor", label: "Dashboard", icon: LayoutDashboard },
      { href: "/auditor/claims", label: "All Claims", icon: FileText },
      { href: "/auditor/policies", label: "All Policies", icon: Shield },
      { href: "/auditor/analytics", label: "Analytics", icon: Eye },
    ],
  },
};

export function Sidebar({ role }: SidebarProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const { disconnect } = useDisconnect();
  const config = roleConfig[role];

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 h-full bg-white border-r border-gray-200 transition-all duration-300 z-40",
        collapsed ? "w-20" : "w-64"
      )}
    >
      {/* Logo */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-gray-100">
        {!collapsed && (
          <Link href="/" className="flex items-center gap-2">
            <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center", config.color)}>
              <Shield className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-gray-900">ClaimChain</span>
          </Link>
        )}
        {collapsed && (
          <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center mx-auto", config.color)}>
            <Shield className="w-5 h-5 text-white" />
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
        >
          {collapsed ? (
            <ChevronRight className="w-4 h-4 text-gray-500" />
          ) : (
            <ChevronLeft className="w-4 h-4 text-gray-500" />
          )}
        </button>
      </div>

      {/* Role Badge */}
      {!collapsed && (
        <div className="px-4 py-3">
          <span className={cn("inline-flex px-3 py-1 rounded-full text-xs font-medium text-white", config.color)}>
            {config.title}
          </span>
        </div>
      )}

      {/* Navigation */}
      <nav className="px-3 py-4 space-y-1">
        {config.links.map((link) => {
          const isActive = pathname === link.href;
          const Icon = link.icon;

          return (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200",
                isActive
                  ? "bg-primary-50 text-primary-600"
                  : "text-gray-600 hover:bg-gray-50 hover:text-gray-900",
                collapsed && "justify-center"
              )}
            >
              <Icon className={cn("w-5 h-5", isActive && "text-primary-500")} />
              {!collapsed && (
                <span className="font-medium text-sm">{link.label}</span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom Actions */}
      <div className="absolute bottom-4 left-0 right-0 px-3 space-y-1">
        <Link
          href="/help"
          className={cn(
            "flex items-center gap-3 px-3 py-2.5 rounded-xl text-gray-500 hover:bg-gray-50 hover:text-gray-700 transition-colors",
            collapsed && "justify-center"
          )}
        >
          <HelpCircle className="w-5 h-5" />
          {!collapsed && <span className="font-medium text-sm">Help & Support</span>}
        </Link>
        <button
          onClick={() => disconnect()}
          className={cn(
            "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-error-600 hover:bg-error-50 transition-colors",
            collapsed && "justify-center"
          )}
        >
          <LogOut className="w-5 h-5" />
          {!collapsed && <span className="font-medium text-sm">Sign Out</span>}
        </button>
      </div>
    </aside>
  );
}
