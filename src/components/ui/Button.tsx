"use client";

import React from "react";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
type ButtonSize = "sm" | "md";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-[#18181B] text-white border border-[#18181B] hover:bg-[#2E2E33] disabled:bg-[#87857E] disabled:border-[#87857E]",
  secondary:
    "bg-white text-[#161614] border border-[#E4E4DF] hover:border-[#D0CFC7] hover:bg-[#F7F7F5] disabled:text-[#87857E]",
  ghost:
    "bg-transparent text-[#575651] border border-transparent hover:bg-[#F2F2EF] hover:text-[#161614] disabled:text-[#87857E]",
  danger:
    "bg-[#FDF0F0] text-[#9B2226] border border-[#F0C6C7] hover:bg-[#FAE1E1] disabled:opacity-60",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-8 px-2.5 text-[12px] gap-1.5",
  md: "h-9 px-3.5 text-[13px] gap-2",
};

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  disabled,
  className = "",
  children,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center rounded-[6px] font-medium transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[#161614]/15 disabled:cursor-not-allowed whitespace-nowrap ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      {...props}
    >
      {loading && (
        <span
          aria-hidden="true"
          className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      )}
      {children}
    </button>
  );
}
