import React from "react";
import { AlertCircle, Inbox } from "lucide-react";
import { Button } from "./Button";

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[6px] border border-[#E4E4DF] bg-white px-6 py-12 text-center">
      <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-[6px] border border-[#E4E4DF] bg-[#F7F7F5] text-[#87857E]">
        <Inbox className="h-4 w-4" />
      </div>
      <h3 className="text-[14px] font-medium text-[#161614]">{title}</h3>
      <p className="mt-1 max-w-sm text-[13px] text-[#575651]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-[6px] border border-[#F0C6C7] bg-[#FDF0F0] px-4 py-3 text-[13px] text-[#9B2226]"
    >
      <div className="flex items-center gap-2.5">
        <AlertCircle className="h-4 w-4 shrink-0 text-[#C9353A]" />
        <span>{message}</span>
      </div>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Muat ulang
        </Button>
      )}
    </div>
  );
}
