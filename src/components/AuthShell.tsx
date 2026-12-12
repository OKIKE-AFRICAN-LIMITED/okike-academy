import type { ReactNode } from "react";

/** Shared layout for the sign-in and sign-up pages. */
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
    <main className="flex-1 bg-[#f7f7f2] text-[#0e0e0e]">
      <div className="max-w-md mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="font-mono text-xs uppercase tracking-widest text-[#595954] mb-2 flex items-center gap-2">
          <span className="inline-block w-2 h-2 bg-[#e3ee32] border border-[#0e0e0e]" />
          {eyebrow}
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-[-0.03em] mb-3">{title}</h1>
        <p className="text-sm text-[#595954] mb-8 leading-relaxed">
          Use the same account you use on okikeenterprises.com. If you
          registered for a course there, you&apos;re already set up.
        </p>
        {children}
      </div>
    </main>
  );
}
