"use client";

import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";

interface StatsCardProps {
  title: string;
  value: string | number;
  change?: string;
  changeType?: "positive" | "negative" | "neutral";
  icon: LucideIcon;
  iconColor?: string;
  iconBgColor?: string;
}

export function StatsCard({
  title,
  value,
  change,
  changeType = "neutral",
  icon: Icon,
  iconColor = "text-primary-500",
  iconBgColor = "bg-primary-50",
}: StatsCardProps) {
  const changeColors = {
    positive: "text-success-600 bg-success-50",
    negative: "text-error-600 bg-error-50",
    neutral: "text-gray-600 bg-gray-100",
  };

  return (
    <div className="bg-white rounded-2xl p-6 shadow-card hover:shadow-card-hover transition-all duration-300">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <p className="mt-2 text-2xl font-bold text-gray-900">{value}</p>
          {change && (
            <span
              className={cn(
                "inline-flex items-center mt-2 px-2 py-0.5 rounded-full text-xs font-medium",
                changeColors[changeType]
              )}
            >
              {change}
            </span>
          )}
        </div>
        <div className={cn("p-3 rounded-xl", iconBgColor)}>
          <Icon className={cn("w-6 h-6", iconColor)} />
        </div>
      </div>
    </div>
  );
}
