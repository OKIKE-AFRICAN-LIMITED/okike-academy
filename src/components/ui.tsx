import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, Clock, Layers, PlayCircle } from "lucide-react";
import { formatCourseLength, videoPosterUrl } from "@/lib/media";

/*
 * Okike Academy design system.
 * Brand: ink #0e0e0e, lime #e3ee32 (accent only), paper #f7f7f2, muted #595954.
 * Neutral surfaces, hairline borders (#e7e7e1), 8px controls / 12px cards,
 * clear type hierarchy, lime reserved for the primary action and progress.
 */

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e0e0e]";

const base = `inline-flex items-center justify-center gap-2 font-semibold transition-colors disabled:opacity-60 rounded-lg ${focus}`;

export const btn = {
  lime: `${base} h-11 px-5 text-sm bg-[#e3ee32] hover:bg-[#d6e11f] text-[#0e0e0e]`,
  dark: `${base} h-11 px-5 text-sm bg-[#0e0e0e] hover:bg-[#2b2b28] text-white`,
  outline: `${base} h-11 px-5 text-sm border border-[#d9d9d3] bg-white hover:border-[#0e0e0e] text-[#0e0e0e]`,
  soft: `${base} h-9 px-3.5 text-[13px] border border-[#e7e7e1] bg-white hover:border-[#0e0e0e] text-[#0e0e0e]`,
  ghost: `${base} h-11 px-3 text-sm text-[#0e0e0e] hover:bg-[#f2f2ec]`,
};

/** Small uppercase overline above headings. */
export function Overline({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <p className={`text-xs font-semibold uppercase tracking-[0.12em] text-[#7a7a73] ${className}`}>
      {children}
    </p>
  );
}

export function ProgressBar({
  value,
  label,
  dark = false,
  className = "",
}: {
  value: number;
  label: string;
  dark?: boolean;
  className?: string;
}) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div
      className={`h-1.5 w-full rounded-full overflow-hidden ${dark ? "bg-white/15" : "bg-[#ecece6]"} ${className}`}
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <div
        className={`h-full rounded-full transition-[width] duration-500 ${dark ? "bg-[#e3ee32]" : "bg-[#0e0e0e]"}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-xl border border-[#e7e7e1] bg-white ${className}`}>{children}</div>;
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  accent = false,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: ReactNode;
  accent?: boolean;
}) {
  return (
    <div className="rounded-xl border border-[#e7e7e1] bg-white p-5">
      <div className="flex items-center gap-3">
        {icon && (
          <span
            className={`w-9 h-9 rounded-lg flex items-center justify-center ${
              accent ? "bg-[#e3ee32] text-[#0e0e0e]" : "bg-[#f4f4ef] text-[#0e0e0e]"
            }`}
          >
            {icon}
          </span>
        )}
        <span className="text-sm font-medium text-[#595954]">{label}</span>
      </div>
      <div className="mt-4 text-3xl font-bold tracking-[-0.03em]">{value}</div>
      {hint && <div className="mt-1 text-xs text-[#7a7a73]">{hint}</div>}
    </div>
  );
}

export function StatGrid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">{children}</div>;
}

export function SectionTitle({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-end justify-between gap-4 mb-4">
      <div>
        <h2 className="text-lg font-bold tracking-[-0.02em] text-[#0e0e0e]">{title}</h2>
        {description && <p className="text-sm text-[#595954] mt-0.5">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon: ReactNode;
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-dashed border-[#d9d9d3] bg-white px-6 py-12 text-center">
      <div className="mx-auto w-11 h-11 rounded-lg bg-[#f4f4ef] flex items-center justify-center mb-4">
        {icon}
      </div>
      <h3 className="text-base font-bold">{title}</h3>
      <p className="mt-1 text-sm text-[#595954] max-w-sm mx-auto">{body}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function CourseCard({
  href,
  title,
  description,
  level,
  coverVideoUrl,
  classes,
  lessons,
  hours,
  progress,
}: {
  href: string;
  title: string;
  description?: string;
  level: string;
  coverVideoUrl: string | null;
  classes: number;
  lessons: number;
  hours?: number;
  progress?: number;
}) {
  const poster = videoPosterUrl(coverVideoUrl);
  const length = hours ? formatCourseLength(hours) : "";
  const started = typeof progress === "number" && progress > 0;
  return (
    <Link
      href={href}
      className={`group flex flex-col rounded-xl border border-[#e7e7e1] bg-white overflow-hidden hover:border-[#cfcfc8] hover:shadow-[0_8px_24px_rgba(14,14,14,0.06)] transition-all ${focus}`}
    >
      <div className="relative aspect-video bg-[#0e0e0e] overflow-hidden">
        {poster ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={poster}
            alt=""
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
          />
        ) : (
          <span className="absolute inset-0 flex items-center justify-center">
            <PlayCircle className="w-10 h-10 text-[#595954]" aria-hidden />
          </span>
        )}
      </div>
      <div className="flex-1 flex flex-col p-5">
        <div className="flex items-center gap-2 text-xs font-medium text-[#595954]">
          <span className="inline-flex items-center rounded-md bg-[#f4f4ef] px-2 py-0.5">{level}</span>
          {length && (
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" aria-hidden /> {length}
            </span>
          )}
        </div>
        <h3 className="mt-3 text-[17px] font-bold tracking-[-0.02em] leading-snug line-clamp-2">{title}</h3>
        {description && (
          <p className="mt-1.5 text-sm text-[#595954] leading-relaxed line-clamp-2">{description}</p>
        )}
        <div className="mt-auto pt-5">
          {started ? (
            <div className="space-y-2">
              <ProgressBar value={progress} label={`${title} progress`} />
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#595954]">{progress}% complete</span>
                <span className="font-semibold inline-flex items-center gap-1">
                  Continue <ArrowRight className="w-3.5 h-3.5" aria-hidden />
                </span>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between text-xs text-[#595954] border-t border-[#f0f0ea] pt-4">
              <span className="inline-flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" aria-hidden /> {classes} classes · {lessons} lessons
              </span>
              <span className="font-semibold text-[#0e0e0e] inline-flex items-center gap-1 group-hover:gap-1.5 transition-all">
                View <ArrowRight className="w-3.5 h-3.5" aria-hidden />
              </span>
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}

export function timeAgo(iso: string | null): string {
  if (!iso) return "—";
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.round(diff / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  const hr = Math.round(min / 60);
  if (hr < 24) return `${hr} hr ago`;
  const day = Math.round(hr / 24);
  if (day < 30) return `${day} day${day === 1 ? "" : "s"} ago`;
  return new Date(iso).toLocaleDateString();
}

export function greeting(): string {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}
