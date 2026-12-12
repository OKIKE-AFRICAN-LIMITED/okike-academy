"use client";

import { CheckCircle2, X } from "lucide-react";

/** Inline success / error line used across the admin screens. */
export function Feedback({
  error,
  notice,
  onClose,
}: {
  error: string | null;
  notice: string | null;
  onClose: () => void;
}) {
  if (!error && !notice) return null;
  return (
    <div
      role={error ? "alert" : "status"}
      className={`flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm ${
        error ? "border-[#f1c7c7] bg-[#fff6f6] text-[#9b1c1c]" : "border-[#e7e7e1] bg-white text-[#0e0e0e]"
      }`}
    >
      {!error && <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-[#4d7c0f]" aria-hidden />}
      <span className="flex-1">{error || notice}</span>
      <button type="button" onClick={onClose} aria-label="Dismiss" className="shrink-0 opacity-60 hover:opacity-100">
        <X className="w-4 h-4" aria-hidden />
      </button>
    </div>
  );
}
