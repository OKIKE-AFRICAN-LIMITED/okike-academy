import type { ReactNode } from "react";
import { CheckCircle2 } from "lucide-react";

/** Two-panel sign-in / sign-up layout in the Okike brand style. */
export function AuthShell({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <main className="flex-1 bg-white text-[#0e0e0e]">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-5 grid lg:grid-cols-2 gap-5 min-h-[calc(100dvh-var(--nav-h))]">
        <section className="hidden lg:flex relative overflow-hidden rounded-2xl bg-[#0e0e0e] text-white p-10 flex-col justify-between">
          <span className="relative inline-flex w-fit items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-[#e3ee32]" /> Okike Academy
          </span>
          <div className="relative">
            <h2 className="text-4xl font-bold tracking-[-0.035em] leading-[1.1]">
              One account for
              <br />
              <span className="text-[#e3ee32]">all of Okike.</span>
            </h2>
            <ul className="mt-8 space-y-3 text-sm text-[#d9d9d4]">
              {[
                "Use the same login as okikeenterprises.com",
                "Your progress saves on every device",
                "Pick up exactly where you left off",
              ].map((t) => (
                <li key={t} className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#e3ee32]" aria-hidden /> {t}
                </li>
              ))}
            </ul>
          </div>
          <p className="relative text-xs text-[#80807a]">© OKIKE Enterprises</p>
        </section>

        <section className="flex items-center justify-center py-6">
          <div className="w-full max-w-md">
            <div className="text-sm font-medium text-[#7a7a73] mb-2">{eyebrow}</div>
            <h1 className="text-3xl font-bold tracking-[-0.03em] mb-2">{title}</h1>
            <p className="text-sm text-[#595954] mb-7 leading-relaxed">
              Registered for a course on okikeenterprises.com? You&apos;re already set up.
              Just sign in with the same account.
            </p>
            {children}
          </div>
        </section>
      </div>
    </main>
  );
}
