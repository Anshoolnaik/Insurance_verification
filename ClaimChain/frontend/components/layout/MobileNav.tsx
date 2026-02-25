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
} from "lucide-react";

interface MobileNavProps {
  role: "patient" | "hospital" | "insurer" | "auditor";
}

const roleConfig = {
  patient: {
    links: [
      { href: "/patient", label: "Home", icon: LayoutDashboard },
      { href: "/patient/claims", label: "Claims", icon: FileText },
      { href: "/patient/policies", label: "Policies", icon: Shield },
      { href: "/patient/settings", label: "Settings", icon: Settings },
    ],
  },
  hospital: {
    links: [
      { href: "/hospital", label: "Home", icon: LayoutDashboard },
      { href: "/hospital/claims", label: "Submit", icon: FileText },
      { href: "/hospital/history", label: "History", icon: FileText },
      { href: "/hospital/settings", label: "Settings", icon: Settings },
    ],
  },
  insurer: {
    links: [
      { href: "/insurer", label: "Home", icon: LayoutDashboard },
      { href: "/insurer/claims", label: "Claims", icon: FileText },
      { href: "/insurer/policies", label: "Policies", icon: Shield },
      { href: "/insurer/treasury", label: "Treasury", icon: Building2 },
    ],
  },
  auditor: {
    links: [
      { href: "/auditor", label: "Home", icon: LayoutDashboard },
      { href: "/auditor/claims", label: "Claims", icon: FileText },
      { href: "/auditor/policies", label: "Policies", icon: Shield },
      { href: "/auditor/analytics", label: "Analytics", icon: Eye },
    ],
  },
};

export function MobileNav({ role }: MobileNavProps) {
  const pathname = usePathname();
  const config = roleConfig[role];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-50 md:hidden safe-area-bottom">
      <div className="flex items-center justify-around py-2">
        {config.links.map((link) => {
          const isActive = pathname === link.href;
          const Icon = link.icon;

          return (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "flex flex-col items-center gap-1 px-4 py-2 rounded-xl transition-colors min-w-[64px]",
                isActive
                  ? "text-primary-600"
                  : "text-gray-500"
              )}
            >
              <Icon className={cn("w-5 h-5", isActive && "text-primary-500")} />
              <span className="text-xs font-medium">{link.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
