"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, Megaphone, Trash2 } from "lucide-react";
import type { Announcement } from "@/lib/db";
import { btn, timeAgo } from "@/components/ui";
import { Feedback } from "./Feedback";
import { api, errMsg, iconBtn, inputCls, labelCls, textareaCls } from "./client";

/** Post, hide and delete notices shown to all students. */
export function AnnouncementsManager({ items }: { items: Announcement[] }) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [linkLabel, setLinkLabel] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function act(key: string, fn: () => Promise<unknown>, success: string) {
    setBusy(key);
    setError(null);
    setNotice(null);
    try {
      await fn();
      setNotice(success);
      startTransition(() => router.refresh());
      return true;
    } catch (e) {
      setError(errMsg(e));
      return false;
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      <Feedback error={error} notice={notice} onClose={() => (setError(null), setNotice(null))} />

      <form
        className="rounded-xl border border-[#e7e7e1] bg-white p-5 space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const ok = await act(
            "post",
            () => api("/api/announcements", "POST", { title, body, linkUrl: linkUrl || null, linkLabel }),
            "Announcement posted. Students see it on the home page and their dashboard."
          );
          if (ok) {
            setTitle("");
            setBody("");
            setLinkUrl("");
            setLinkLabel("");
          }
        }}
      >
        <div>
          <h2 className="text-base font-bold">New announcement</h2>
          <p className="text-sm text-[#595954]">Shown at the top of the home page and every student’s dashboard.</p>
        </div>
        <div>
          <label htmlFor="a-title" className={labelCls}>
            Title
          </label>
          <input id="a-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} required className={inputCls} placeholder="Class 9 is complete" />
        </div>
        <div>
          <label htmlFor="a-body" className={labelCls}>
            Message
          </label>
          <textarea id="a-body" value={body} onChange={(e) => setBody(e.target.value)} maxLength={1000} rows={3} required className={textareaCls} placeholder="Parts 5 and 6 of IP Addressing are now live." />
        </div>
        <div className="grid gap-4 sm:grid-cols-[1fr_200px]">
          <div>
            <label htmlFor="a-link" className={labelCls}>
              Button link <span className="font-normal text-[#7a7a73]">(optional)</span>
            </label>
            <input id="a-link" type="url" value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} className={inputCls} placeholder="https://academy.okikeenterprises.com/courses/…" />
          </div>
          <div>
            <label htmlFor="a-label" className={labelCls}>
              Button text
            </label>
            <input id="a-label" value={linkLabel} onChange={(e) => setLinkLabel(e.target.value)} maxLength={40} className={inputCls} placeholder="Watch now" />
          </div>
        </div>
        <button type="submit" disabled={busy === "post" || !title.trim() || !body.trim()} className={btn.dark}>
          {busy === "post" ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden /> : <Megaphone className="w-4 h-4" aria-hidden />} Post announcement
        </button>
      </form>

      <section className="space-y-3">
        <h2 className="text-base font-bold">Posted</h2>
        {items.length === 0 && (
          <div className="rounded-xl border border-dashed border-[#e7e7e1] bg-white p-8 text-center text-sm text-[#595954]">
            No announcements yet.
          </div>
        )}
        {items.map((a) => (
          <article key={a.id} className={`rounded-xl border bg-white p-4 ${a.active ? "border-[#e7e7e1]" : "border-dashed border-[#e7e7e1] opacity-70"}`}>
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-bold text-[15px]">{a.title}</h3>
                  <span className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${a.active ? "bg-[#e3ee32]" : "bg-[#f4f4ef] text-[#595954]"}`}>
                    {a.active ? "Showing" : "Hidden"}
                  </span>
                </div>
                <p className="mt-1 text-sm text-[#2b2b28] whitespace-pre-line">{a.body}</p>
                <p className="mt-2 text-xs text-[#7a7a73]">
                  {a.createdBy} · {timeAgo(a.createdAt)}
                  {a.linkUrl ? ` · links to ${a.linkUrl}` : ""}
                </p>
              </div>
              <div className="flex shrink-0">
                <button
                  type="button"
                  className={iconBtn}
                  disabled={busy === a.id}
                  aria-label={a.active ? `Hide ${a.title}` : `Show ${a.title}`}
                  onClick={() =>
                    act(a.id, () => api(`/api/announcements/${a.id}`, "PATCH", { active: !a.active }), a.active ? "Announcement hidden." : "Announcement showing again.")
                  }
                >
                  {a.active ? <EyeOff className="w-4 h-4" aria-hidden /> : <Eye className="w-4 h-4" aria-hidden />}
                </button>
                <button type="button" className={iconBtn} aria-label={`Delete ${a.title}`} onClick={() => setConfirm(a.id)}>
                  <Trash2 className="w-4 h-4" aria-hidden />
                </button>
              </div>
            </div>
            {confirm === a.id && (
              <div className="mt-3 flex items-center justify-end gap-2 text-sm">
                Delete this announcement?
                <button type="button" className={btn.soft} onClick={() => setConfirm(null)}>
                  Cancel
                </button>
                <button
                  type="button"
                  className="inline-flex items-center h-9 px-3.5 rounded-lg text-[13px] font-semibold bg-[#b31f1f] text-white"
                  onClick={() => act(a.id, () => api(`/api/announcements/${a.id}`, "DELETE"), "Announcement deleted.")}
                >
                  Delete
                </button>
              </div>
            )}
          </article>
        ))}
      </section>
    </div>
  );
}
