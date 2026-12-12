import Link from "next/link";
import type { ReactNode } from "react";
import {
  BookOpen,
  Clapperboard,
  Compass,
  GraduationCap,
  PlusCircle,
  ShieldCheck,
} from "lucide-react";
import type { CurrentUser } from "@/lib/auth";

type NavKey = "learning" | "instructor" | "admin";

/** Dashboard layout: light side menu + content area. */
export function DashboardShell({
  user,
  active,
  children,
}: {
  user: CurrentUser;
  active: NavKey;
  children: ReactNode;
}) {
  const items = [
    { key: "learning", href: "/dashboard", label: "My learning", icon: BookOpen, show: true },
    { key: "instructor", href: "/instructor", label: "Instructor", icon: GraduationCap, show: user.isStaff },
    { key: "admin", href: "/admin", label: "Admin", icon: ShieldCheck, show: user.isAdmin },
    { key: "explore", href: "/", label: "Browse courses", icon: Compass, show: true },
  ].filter((i) => i.show);
  const tools = [
    { href: "/create", label: "Build a course", icon: PlusCircle },
    { href: "/video-studio", label: "Video queue", icon: Clapperboard },
  ];
  const role = user.isAdmin ? "Admin" : user.isStaff ? "Instructor" : "Student";
  const linkCls = (on: boolean) =>
    `relative flex items-center gap-3 px-3 h-10 rounded-lg text-sm whitespace-nowrap transition-colors ${
      on ? "bg-[#f4f4ef] text-[#0e0e0e] font-semibold" : "text-[#595954] font-medium hover:bg-[#f7f7f2] hover:text-[#0e0e0e]"
    }`;

  return (
    <div className="flex-1 bg-[#fafaf7]">
      <div className="max-w-[1200px] mx-auto px-5 lg:px-8 py-8 flex flex-col lg:flex-row gap-8">
        <aside className="lg:w-60 shrink-0">
          <div className="lg:sticky lg:top-24 rounded-xl border border-[#e7e7e1] bg-white p-3">
            <div className="flex items-center gap-3 px-2 pt-1 pb-4 mb-2 border-b border-[#f0f0ea]">
              <span className="w-9 h-9 rounded-full bg-[#0e0e0e] text-[#e3ee32] font-bold text-sm flex items-center justify-center shrink-0">
                {user.name.charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0">
                <div className="text-sm font-semibold truncate">{user.name}</div>
                <div className="text-xs text-[#7a7a73]">{role}</div>
              </div>
            </div>
            <nav aria-label="Dashboard" className="flex lg:flex-col gap-0.5 overflow-x-auto">
              {items.map(({ key, href, label, icon: Icon }) => {
                const on = key === active;
                return (
                  <Link key={href} href={href} aria-current={on ? "page" : undefined} className={linkCls(on)}>
                    {on && <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full bg-[#e3ee32]" aria-hidden />}
                    <Icon className="w-4 h-4" aria-hidden /> {label}
                  </Link>
                );
              })}
            </nav>
            {user.isStaff && (
              <div className="hidden lg:block mt-3 pt-3 border-t border-[#f0f0ea]">
                <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#8a8a83]">
                  Course tools
                </p>
                {tools.map(({ href, label, icon: Icon }) => (
                  <Link key={href} href={href} className={linkCls(false)}>
                    <Icon className="w-4 h-4" aria-hidden /> {label}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </aside>
        <div className="flex-1 min-w-0 space-y-8">{children}</div>
      </div>
    </div>
  );
}

export function DashHeader({
  title,
  subtitle,
  actions,
}: {
  label?: string;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[28px] font-bold tracking-[-0.03em]">{title}</h1>
        {subtitle && <p className="mt-1 text-[15px] text-[#595954]">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
