"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Ban, Loader2, RotateCcw, ShieldCheck } from "lucide-react";
import { btn } from "@/components/ui";
import { Feedback } from "./Feedback";
import { api, errMsg } from "./client";

/** Suspend / restore a student. */
export function SuspendControl({
  userId,
  name,
  suspended,
  isStaff,
  isSelf,
}: {
  userId: string;
  name: string;
  suspended: boolean;
  isStaff: boolean;
  isSelf: boolean;
}) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function set(next: boolean) {
    setBusy(true);
    setError(null);
    try {
      await api(`/api/admin/learners/${userId}`, "PATCH", { suspended: next });
      setNotice(next ? `${name} can no longer open the academy.` : `${name} can use the academy again.`);
      setConfirm(false);
      startTransition(() => router.refresh());
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <Feedback error={error} notice={notice} onClose={() => (setError(null), setNotice(null))} />
      {suspended ? (
        <button type="button" onClick={() => set(false)} disabled={busy} className={btn.dark}>
          {busy ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden /> : <ShieldCheck className="w-4 h-4" aria-hidden />}
          Restore access
        </button>
      ) : isStaff || isSelf ? (
        <p className="text-sm text-[#595954]">
          {isSelf ? "You can’t suspend your own account." : "Admins and instructors can’t be suspended. Remove their role first on the Team page."}
        </p>
      ) : confirm ? (
        <div className="rounded-lg border border-[#f1c7c7] bg-[#fff6f6] p-3.5 space-y-3">
          <p className="text-sm">
            Suspend <strong>{name}</strong>? They’ll be blocked from every course until you restore access. Their progress is kept.
          </p>
          <div className="flex gap-2">
            <button type="button" className={btn.soft} onClick={() => setConfirm(false)}>
              Cancel
            </button>
            <button
              type="button"
              onClick={() => set(true)}
              disabled={busy}
              className="inline-flex items-center gap-2 h-9 px-3.5 rounded-lg text-[13px] font-semibold bg-[#b31f1f] text-white hover:bg-[#9b1c1c]"
            >
              {busy && <Loader2 className="w-4 h-4 animate-spin" aria-hidden />} Suspend
            </button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => setConfirm(true)} className={`${btn.outline} text-[#9b1c1c]`}>
          <Ban className="w-4 h-4" aria-hidden /> Suspend student
        </button>
      )}
    </div>
  );
}

/** Clears a student's progress in one course (or all courses when courseId is omitted). */
export function ResetProgress({ userId, courseId, courseTitle }: { userId: string; courseId?: string; courseTitle?: string }) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (confirm) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-[#595954]">
          Clear progress{courseTitle ? ` in ${courseTitle}` : " in every course"}?
        </span>
        <button type="button" className="h-8 px-3 rounded-lg border border-[#e7e7e1] text-xs font-semibold" onClick={() => setConfirm(false)}>
          Cancel
        </button>
        <button
          type="button"
          disabled={busy}
          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#b31f1f] text-white text-xs font-semibold"
          onClick={async () => {
            setBusy(true);
            setError(null);
            try {
              await api(`/api/admin/learners/${userId}`, "POST", { action: "reset", courseId });
              setConfirm(false);
              startTransition(() => router.refresh());
            } catch (e) {
              setError(errMsg(e));
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden />} Clear
        </button>
        {error && (
          <span role="alert" className="text-xs text-[#9b1c1c]">
            {error}
          </span>
        )}
      </div>
    );
  }
  return (
    <button
      type="button"
      onClick={() => setConfirm(true)}
      className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[#e7e7e1] bg-white text-xs font-semibold hover:border-[#0e0e0e]"
    >
      <RotateCcw className="w-3.5 h-3.5" aria-hidden /> Reset progress
    </button>
  );
}
