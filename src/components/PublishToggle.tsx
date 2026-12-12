"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2 } from "lucide-react";

export function PublishToggle({
  courseId,
  published,
}: {
  courseId: string;
  published: boolean;
}) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  async function toggle() {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/courses/${courseId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ published: !published }),
      });
      if (!res.ok) throw new Error((await res.json()).error || "Update failed");
      startTransition(() => router.refresh());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={toggle}
        disabled={saving}
        className={`inline-flex items-center gap-1.5 h-10 px-4 text-xs font-bold border transition-colors disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e0e0e] ${
          published
            ? "bg-[#ffffff] text-[#0e0e0e] border-[#0e0e0e] hover:bg-[#f7f7f2]"
            : "bg-[#e3ee32] text-[#0e0e0e] border-[#0e0e0e] hover:bg-[#d8e324]"
        }`}
      >
        {saving ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden />
        ) : published ? (
          <EyeOff className="w-3.5 h-3.5" aria-hidden />
        ) : (
          <Eye className="w-3.5 h-3.5" aria-hidden />
        )}
        {published ? "Unpublish" : "Publish"}
      </button>
      {error && (
        <span role="alert" className="text-[11px] text-[#b31f1f]">
          {error}
        </span>
      )}
    </div>
  );
}
