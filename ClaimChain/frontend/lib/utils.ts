import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Format USDC amount (6 decimals)
export function formatUSDC(amount: bigint | number | string): string {
  const value = typeof amount === "bigint" ? amount : BigInt(amount || 0);
  const formatted = Number(value) / 1_000_000;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(formatted);
}

// Parse USDC amount to bigint
export function parseUSDC(amount: string | number): bigint {
  const value = typeof amount === "string" ? parseFloat(amount) : amount;
  return BigInt(Math.round(value * 1_000_000));
}

// Format date from timestamp
export function formatDate(timestamp: bigint | number): string {
  const date = new Date(Number(timestamp) * 1000);
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}

// Format date with time
export function formatDateTime(timestamp: bigint | number): string {
  const date = new Date(Number(timestamp) * 1000);
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

// Shorten address
export function shortenAddress(address: string, chars = 4): string {
  return `${address.slice(0, chars + 2)}...${address.slice(-chars)}`;
}

// Coverage type labels
export const COVERAGE_TYPES = ["Basic", "Standard", "Premium", "Comprehensive"] as const;

// Policy status labels
export const POLICY_STATUS = ["Inactive", "Active", "Expired", "Cancelled"] as const;

// Claim status labels
export const CLAIM_STATUS = [
  "Submitted",
  "Under Review",
  "Approved",
  "Rejected",
  "Paid",
  "Disputed",
  "Resolved",
] as const;

// Rejection reason labels
export const REJECTION_REASONS = [
  "None",
  "Policy Inactive",
  "Policy Expired",
  "Coverage Limit Exceeded",
  "Procedure Not Covered",
  "Duplicate Claim",
  "Invalid Documentation",
  "Fraud Suspected",
  "Deductible Not Met",
  "Other",
] as const;

// Get status color
export function getStatusColor(status: number, type: "claim" | "policy" = "claim"): string {
  if (type === "claim") {
    switch (status) {
      case 0: // Submitted
        return "bg-info-50 text-info-600";
      case 1: // Under Review
        return "bg-warning-50 text-warning-600";
      case 2: // Approved
        return "bg-success-50 text-success-600";
      case 3: // Rejected
        return "bg-error-50 text-error-600";
      case 4: // Paid
        return "bg-success-50 text-success-600";
      case 5: // Disputed
        return "bg-warning-50 text-warning-600";
      case 6: // Resolved
        return "bg-gray-100 text-gray-600";
      default:
        return "bg-gray-100 text-gray-600";
    }
  } else {
    switch (status) {
      case 0: // Inactive
        return "bg-gray-100 text-gray-600";
      case 1: // Active
        return "bg-success-50 text-success-600";
      case 2: // Expired
        return "bg-error-50 text-error-600";
      case 3: // Cancelled
        return "bg-error-50 text-error-600";
      default:
        return "bg-gray-100 text-gray-600";
    }
  }
}

// Common procedure codes with descriptions
export const PROCEDURE_CODES: { code: string; name: string; category: string }[] = [
  { code: "99213", name: "Office Visit - Established Patient (15 min)", category: "Office Visit" },
  { code: "99214", name: "Office Visit - Established Patient (25 min)", category: "Office Visit" },
  { code: "99215", name: "Office Visit - Established Patient (40 min)", category: "Office Visit" },
  { code: "99203", name: "Office Visit - New Patient (30 min)", category: "Office Visit" },
  { code: "99204", name: "Office Visit - New Patient (45 min)", category: "Office Visit" },
  { code: "99396", name: "Preventive Visit (40-64 years)", category: "Preventive" },
  { code: "90834", name: "Psychotherapy (45 min)", category: "Mental Health" },
  { code: "90837", name: "Psychotherapy (60 min)", category: "Mental Health" },
  { code: "90847", name: "Family Psychotherapy", category: "Mental Health" },
  { code: "36415", name: "Venipuncture (Blood Draw)", category: "Lab" },
  { code: "80053", name: "Comprehensive Metabolic Panel", category: "Lab" },
  { code: "85025", name: "Complete Blood Count", category: "Lab" },
  { code: "71046", name: "Chest X-Ray", category: "Imaging" },
  { code: "73030", name: "Shoulder X-Ray", category: "Imaging" },
];
