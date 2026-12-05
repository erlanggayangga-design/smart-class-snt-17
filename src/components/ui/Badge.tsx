import React from "react";

type BadgeVariant = "success" | "warning" | "danger" | "neutral";

interface BadgeProps {
  variant?: BadgeVariant;
  dot?: boolean;
  children: React.ReactNode;
  className?: string;
}

const badgeStyles: Record<BadgeVariant, { box: string; dot: string }> = {
  success: {
    box: "bg-[#ECF7F0] text-[#15623B] border-[#C5E6D2]",
    dot: "bg-[#1D8A52]",
  },
  warning: {
    box: "bg-[#FDF5E6] text-[#8A5300] border-[#F0D9A8]",
    dot: "bg-[#C97A00]",
  },
  danger: {
    box: "bg-[#FDF0F0] text-[#9B2226] border-[#F0C6C7]",
    dot: "bg-[#C9353A]",
  },
  neutral: {
    box: "bg-[#F2F2EF] text-[#575651] border-[#E4E4DF]",
    dot: "bg-[#87857E]",
  },
};

export function Badge({
  variant = "neutral",
  dot = true,
  children,
  className = "",
}: BadgeProps) {
  const style = badgeStyles[variant];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[4px] border px-2 py-0.5 text-[11px] font-medium leading-4 whitespace-nowrap ${style.box} ${className}`}
    >
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />}
      {children}
    </span>
  );
}
