"use client";

import { useSyncExternalStore } from "react";
import { ArrowRight, Megaphone, X } from "lucide-react";
import type { Announcement } from "@/lib/db";

const KEY = "okike-dismissed-notices";
const listeners = new Set<() => void>();
const read = () => (typeof window === "undefined" ? "" : localStorage.getItem(KEY) || "");
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

/** Active announcements, newest first. Students can dismiss each one. */
export function AnnouncementBar({ items }: { items: Pick<Announcement, "id" | "title" | "body" | "linkUrl" | "linkLabel">[] }) {
  const dismissedRaw = useSyncExternalStore(subscribe, read, () => "");
  const dismissed = new Set(dismissedRaw.split(",").filter(Boolean));
  const visible = items.filter((a) => !dismissed.has(a.id)).slice(0, 2);
  if (visible.length === 0) return null;

  const dismiss = (id: string) => {
    localStorage.setItem(KEY, [...dismissed, id].slice(-50).join(","));
    listeners.forEach((fn) => fn());
  };

  return (
    <div className="space-y-2">
      {visible.map((a) => (
        <div key={a.id} role="status" className="flex items-start gap-3 rounded-xl border border-[#e7e7e1] bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <span className="mt-0.5 w-8 h-8 rounded-lg bg-[#e3ee32] flex items-center justify-center shrink-0">
            <Megaphone className="w-4 h-4" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-bold text-sm">{a.title}</p>
            <p className="text-sm text-[#595954] whitespace-pre-line break-words">{a.body}</p>
            {a.linkUrl && (
              <a href={a.linkUrl} className="mt-1.5 inline-flex items-center gap-1 text-[13px] font-semibold hover:underline underline-offset-4">
                {a.linkLabel || "Learn more"} <ArrowRight className="w-3.5 h-3.5" aria-hidden />
              </a>
            )}
          </div>
          <button
            type="button"
            onClick={() => dismiss(a.id)}
            aria-label={`Dismiss ${a.title}`}
            className="w-10 h-10 -mr-2 -mt-1 inline-flex items-center justify-center rounded-lg text-[#7a7a73] hover:bg-[#f2f2ec] hover:text-[#0e0e0e] shrink-0"
          >
            <X className="w-4 h-4" aria-hidden />
          </button>
        </div>
      ))}
    </div>
  );
}
