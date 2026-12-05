"use client";

import React from "react";

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  function Select({ label, error, className = "", id, children, ...props }, ref) {
    const selectId = id || props.name;
    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label
            htmlFor={selectId}
            className="block text-[12px] font-medium text-[#161614]"
          >
            {label}
          </label>
        )}
        <select
          ref={ref}
          id={selectId}
          className={`h-9 w-full rounded-[6px] border bg-white px-2.5 text-[13px] text-[#161614] transition-colors duration-150 focus:outline-none ${
            error
              ? "border-[#C9353A] focus:border-[#9B2226]"
              : "border-[#E4E4DF] hover:border-[#D0CFC7] focus:border-[#161614]"
          } disabled:bg-[#F2F2EF] disabled:text-[#87857E] ${className}`}
          {...props}
        >
          {children}
        </select>
        {error && <p className="text-[12px] text-[#9B2226]">{error}</p>}
      </div>
    );
  }
);
