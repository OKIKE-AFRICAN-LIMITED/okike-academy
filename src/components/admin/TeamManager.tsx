"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, UserPlus, X } from "lucide-react";
import type { TeamMember } from "@/lib/team";
import { btn } from "@/components/ui";
import { Feedback } from "./Feedback";
import { api, errMsg, inputCls, labelCls } from "./client";

const ROLE_INFO = {
  admin: "Everything: courses, students, roles and announcements.",
  instructor: "Build and edit courses, see learners’ progress.",
} as const;

/** Give or take away the admin / instructor roles (shared with the main Okike site). */
export function TeamManager({ team, currentUserId }: { team: TeamMember[]; currentUserId: string }) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"instructor" | "admin">("instructor");
  const [busy, setBusy] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setBusy("add");
    setError(null);
    setNotice(null);
    try {
      const res = await api<{ already?: boolean }>("/api/admin/roles", "POST", { email, role });
      setNotice(res.already ? `${email} is already ${role === "admin" ? "an admin" : "an instructor"}.` : `${email} is now ${role === "admin" ? "an admin" : "an instructor"}.`);
      setEmail("");
      startTransition(() => router.refresh());
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(null);
    }
  }

  async function removeRole(m: TeamMember, r: "admin" | "instructor") {
    const key = `${m.id}-${r}`;
    setBusy(key);
    setError(null);
    setNotice(null);
    try {
      await api("/api/admin/roles", "DELETE", { userId: m.id, role: r });
      setNotice(`${m.name} is no longer ${r === "admin" ? "an admin" : "an instructor"}.`);
      setConfirm(null);
      startTransition(() => router.refresh());
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      <Feedback error={error} notice={notice} onClose={() => (setError(null), setNotice(null))} />

      <form onSubmit={add} className="rounded-xl border border-[#e7e7e1] bg-white p-5 space-y-4">
        <div>
          <h2 className="text-base font-bold">Add someone to the team</h2>
          <p className="text-sm text-[#595954]">They need an Okike account first. Use the email they sign in with.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
          <div>
            <label htmlFor="team-email" className={labelCls}>
              Email
            </label>
            <input
              id="team-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className={inputCls}
              autoComplete="off"
            />
          </div>
          <fieldset>
            <legend className={labelCls}>Role</legend>
            <div className="flex rounded-lg bg-[#f4f4ef] p-0.5 text-[13px] font-semibold">
              {(["instructor", "admin"] as const).map((r) => (
                <label
                  key={r}
                  className={`h-9 px-3.5 inline-flex items-center rounded-md cursor-pointer capitalize ${role === r ? "bg-white shadow-sm" : "text-[#595954]"}`}
                >
                  <input type="radio" name="role" value={r} checked={role === r} onChange={() => setRole(r)} className="sr-only" />
                  {r}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
        <p className="text-xs text-[#7a7a73]">{ROLE_INFO[role]}</p>
        <button type="submit" disabled={busy === "add" || !email.trim()} className={btn.dark}>
          {busy === "add" ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden /> : <UserPlus className="w-4 h-4" aria-hidden />}
          Give {role} role
        </button>
      </form>

      <div className="rounded-xl bg-white border border-[#e7e7e1] divide-y divide-[#f0f0ea]">
        {team.map((m) => {
          const isAdmin = m.roles.includes("admin");
          return (
            <div key={m.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
              <span
                className={`w-9 h-9 rounded-full font-bold flex items-center justify-center shrink-0 ${
                  isAdmin ? "bg-[#0e0e0e] text-[#e3ee32]" : "bg-[#f4f4ef]"
                }`}
              >
                {m.name.charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <div className="font-bold text-sm truncate">
                  {m.name}
                  {m.id === currentUserId && <span className="ml-1.5 text-xs font-medium text-[#7a7a73]">(you)</span>}
                </div>
                <div className="text-xs text-[#595954] truncate">{m.email}</div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {(["admin", "instructor"] as const)
                  .filter((r) => m.roles.includes(r))
                  .map((r) => {
                    const key = `${m.id}-${r}`;
                    const locked = r === "admin" && m.id === currentUserId;
                    if (confirm === key) {
                      return (
                        <span key={r} className="inline-flex items-center gap-1.5 text-xs">
                          Remove {r}?
                          <button type="button" className="h-7 px-2.5 rounded-md border border-[#e7e7e1] font-semibold" onClick={() => setConfirm(null)}>
                            No
                          </button>
                          <button
                            type="button"
                            disabled={busy === key}
                            className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md bg-[#b31f1f] text-white font-semibold"
                            onClick={() => removeRole(m, r)}
                          >
                            {busy === key && <Loader2 className="w-3 h-3 animate-spin" aria-hidden />} Yes
                          </button>
                        </span>
                      );
                    }
                    return (
                      <span
                        key={r}
                        className={`inline-flex items-center gap-1 rounded-md pl-2 ${locked ? "pr-2" : "pr-1"} py-0.5 text-[11px] font-semibold capitalize ${
                          r === "admin" ? "bg-[#e3ee32]" : "bg-[#f4f4ef] text-[#595954]"
                        }`}
                      >
                        {r}
                        {!locked && (
                          <button
                            type="button"
                            onClick={() => setConfirm(key)}
                            aria-label={`Remove ${r} role from ${m.name}`}
                            className="w-4 h-4 inline-flex items-center justify-center rounded hover:bg-black/10"
                          >
                            <X className="w-3 h-3" aria-hidden />
                          </button>
                        )}
                      </span>
                    );
                  })}
              </div>
            </div>
          );
        })}
        {team.length === 0 && <div className="p-6 text-sm text-[#595954]">No admins or instructors found.</div>}
      </div>
      <p className="px-1 text-xs text-[#7a7a73]">
        Roles are shared with okikeenterprises.com, so a change here applies on the main site too. You can’t remove your own
        admin role.
      </p>
    </div>
  );
}
