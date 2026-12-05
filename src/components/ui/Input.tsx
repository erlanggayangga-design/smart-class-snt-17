"use client";

import React from "react";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  function Input({ label, error, hint, className = "", id, ...props }, ref) {
    const inputId = id || props.name;
    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-[12px] font-medium text-[#161614]"
          >
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          className={`h-9 w-full rounded-[6px] border bg-white px-3 text-[13px] text-[#161614] placeholder:text-[#87857E] transition-colors duration-150 focus:outline-none ${
            error
              ? "border-[#C9353A] focus:border-[#9B2226]"
              : "border-[#E4E4DF] hover:border-[#D0CFC7] focus:border-[#161614]"
          } disabled:bg-[#F2F2EF] disabled:text-[#87857E] ${className}`}
          {...props}
        />
        {error ? (
          <p className="text-[12px] text-[#9B2226]">{error}</p>
        ) : hint ? (
          <p className="text-[12px] text-[#87857E]">{hint}</p>
        ) : null}
      </div>
    );
  }
);
