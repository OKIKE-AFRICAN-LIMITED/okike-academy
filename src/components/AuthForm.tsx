"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2, MailCheck } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { startPageLoader } from "@/lib/page-loader";

type Mode = "login" | "signup";

const inputCls =
  "w-full h-11 px-3.5 rounded-lg bg-white border border-[#d9d9d3] focus:border-[#0e0e0e] focus:outline-none text-base text-[#0e0e0e]";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden>
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.4.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z" />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor" aria-hidden>
      <path d="M12 .5a11.5 11.5 0 0 0-3.6 22.4c.6.1.8-.3.8-.6v-2c-3.2.7-3.9-1.5-3.9-1.5-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.7-1.6-2.6-.3-5.3-1.3-5.3-5.7 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0c2.2-1.5 3.2-1.2 3.2-1.2.6 1.6.2 2.8.1 3.1.8.8 1.2 1.9 1.2 3.1 0 4.4-2.7 5.4-5.3 5.7.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A11.5 11.5 0 0 0 12 .5z" />
    </svg>
  );
}

export function AuthForm({
  mode,
  next,
  initialError,
}: {
  mode: Mode;
  next: string;
  initialError?: string | null;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState<null | "email" | "google" | "github">(null);
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [checkEmail, setCheckEmail] = useState(false);

  const callbackUrl = () =>
    `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy("email");
    setError(null);
    const supabase = createSupabaseBrowserClient();
    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        startPageLoader();
        router.replace(next);
        router.refresh();
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { full_name: name.trim() },
            emailRedirectTo: callbackUrl(),
          },
        });
        if (error) throw error;
        if (data.session) {
          startPageLoader();
          router.replace(next);
          router.refresh();
        } else {
          setCheckEmail(true);
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Something went wrong";
      setError(
        /invalid login credentials/i.test(msg)
          ? "That email and password don't match. If you signed up with Google or GitHub on okikeenterprises.com, use that button instead."
          : msg
      );
    } finally {
      setBusy(null);
    }
  }

  async function handleOAuth(provider: "google" | "github") {
    setBusy(provider);
    setError(null);
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: callbackUrl() },
    });
    if (error) {
      setError(error.message);
      setBusy(null);
    }
  }

  if (checkEmail) {
    return (
      <div className="rounded-xl border border-[#e7e7e1] bg-[#fafaf7] p-8 text-center space-y-3">
        <MailCheck className="w-8 h-8 mx-auto" aria-hidden />
        <h2 className="text-xl font-bold tracking-[-0.02em]">Check your email</h2>
        <p className="text-sm text-[#595954]">
          We sent a confirmation link to <strong className="text-[#0e0e0e]">{email}</strong>.
          Open it to finish creating your account.
        </p>
      </div>
    );
  }

  const otherHref = `${mode === "login" ? "/signup" : "/login"}?next=${encodeURIComponent(next)}`;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => handleOAuth("google")}
          disabled={busy !== null}
          className="inline-flex items-center justify-center gap-2 h-11 rounded-lg border border-[#d9d9d3] hover:border-[#0e0e0e] bg-white text-sm font-semibold disabled:opacity-60"
        >
          {busy === "google" ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden /> : <GoogleIcon />}
          Continue with Google
        </button>
        <button
          type="button"
          onClick={() => handleOAuth("github")}
          disabled={busy !== null}
          className="inline-flex items-center justify-center gap-2 h-11 rounded-lg border border-[#d9d9d3] hover:border-[#0e0e0e] bg-white text-sm font-semibold disabled:opacity-60"
        >
          {busy === "github" ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden /> : <GitHubIcon />}
          Continue with GitHub
        </button>
      </div>

      <div className="flex items-center gap-3 text-xs font-semibold text-[#80807a]">
        <span className="flex-1 h-px bg-[#ecece6]" /> or with email <span className="flex-1 h-px bg-[#ecece6]" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === "signup" && (
          <div className="space-y-1.5">
            <label htmlFor="name" className="block text-sm font-semibold">Full name</label>
            <input id="name" required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
          </div>
        )}
        <div className="space-y-1.5">
          <label htmlFor="email" className="block text-sm font-semibold">Email</label>
          <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="password" className="block text-sm font-semibold">Password</label>
          <input
            id="password"
            type="password"
            required
            minLength={6}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputCls}
          />
          {mode === "signup" && (
            <p className="text-xs text-[#595954]">At least 6 characters.</p>
          )}
        </div>

        {error && (
          <div role="alert" className="flex items-start gap-2 p-3 rounded-lg bg-[#fff5f5] text-[#b31f1f] text-sm">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={busy !== null}
          className="w-full inline-flex items-center justify-center gap-2 h-11 rounded-lg bg-[#0e0e0e] hover:bg-[#2a2a27] text-white font-bold text-sm disabled:opacity-60"
        >
          {busy === "email" && <Loader2 className="w-4 h-4 animate-spin" aria-hidden />}
          {mode === "login" ? "Sign in" : "Create account"}
        </button>
      </form>

      <p className="text-sm text-[#595954] text-center">
        {mode === "login" ? "New to Okike? " : "Already have an account? "}
        <Link href={otherHref} className="font-semibold text-[#0e0e0e] underline underline-offset-4">
          {mode === "login" ? "Create an account" : "Sign in"}
        </Link>
      </p>
    </div>
  );
}
