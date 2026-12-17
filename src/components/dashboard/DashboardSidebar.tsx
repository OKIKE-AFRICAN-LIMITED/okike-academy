"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Clapperboard,
  Compass,
  GraduationCap,
  LayoutDashboard,
  Layers,
  Megaphone,
  Menu,
  PlusCircle,
  UserCog,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";

export type NavKey =
  | "learning"
  | "instructor"
  | "admin"
  | "courses"
  | "students"
  | "team"
  | "announcements";

interface Item {
  key: string;
  href: string;
  label: string;
  icon: LucideIcon;
}

export interface SidebarUser {
  name: string;
  email: string;
  isStaff: boolean;
  isAdmin: boolean;
}

function groupsFor(user: SidebarUser): { title: string; items: Item[] }[] {
  const learn: Item[] = [
    { key: "learning", href: "/dashboard", label: "My learning", icon: BookOpen },
    { key: "explore", href: "/", label: "Browse courses", icon: Compass },
  ];
  if (user.isStaff) learn.splice(1, 0, { key: "instructor", href: "/instructor", label: "Instructor", icon: GraduationCap });

  const manage: Item[] = [];
  if (user.isAdmin) manage.push({ key: "admin", href: "/admin", label: "Overview", icon: LayoutDashboard });
  if (user.isStaff) manage.push({ key: "courses", href: "/admin/courses", label: "Courses", icon: Layers });
  if (user.isAdmin) {
    manage.push(
      { key: "students", href: "/admin/students", label: "Students", icon: Users },
      { key: "team", href: "/admin/team", label: "Team and roles", icon: UserCog },
      { key: "announcements", href: "/admin/announcements", label: "Announcements", icon: Megaphone }
    );
  }

  const tools: Item[] = user.isStaff
    ? [
        { key: "create", href: "/create", label: "Build a course", icon: PlusCircle },
        { key: "video", href: "/video-studio", label: "Video queue", icon: Clapperboard },
      ]
    : [];

  return [
    { title: "Learn", items: learn },
    { title: "Manage", items: manage },
    { title: "Course tools", items: tools },
  ].filter((g) => g.items.length > 0);
}

function NavList({ user, active, onNavigate }: { user: SidebarUser; active: NavKey; onNavigate?: () => void }) {
  return (
    <nav aria-label="Dashboard" className="space-y-6">
      {groupsFor(user).map((g) => (
        <div key={g.title}>
          <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#8a8a83]">{g.title}</p>
          <ul className="space-y-0.5">
            {g.items.map(({ key, href, label, icon: Icon }) => {
              const on = key === active;
              return (
                <li key={key}>
                  <Link
                    href={href}
                    onClick={onNavigate}
                    aria-current={on ? "page" : undefined}
                    className={`relative flex items-center gap-3 px-3 h-10 rounded-lg text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0e0e0e] ${
                      on
                        ? "bg-[#f4f4ef] text-[#0e0e0e] font-semibold"
                        : "text-[#595954] font-medium hover:bg-[#f7f7f2] hover:text-[#0e0e0e]"
                    }`}
                  >
                    {on && <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full bg-[#e3ee32]" aria-hidden />}
                    <Icon className="w-[18px] h-[18px] shrink-0" aria-hidden />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function UserCard({ user }: { user: SidebarUser }) {
  const role = user.isAdmin ? "Admin" : user.isStaff ? "Instructor" : "Student";
  return (
    <div className="flex items-center gap-3 rounded-lg bg-[#fafaf7] border border-[#f0f0ea] px-3 py-2.5">
      <span className="w-9 h-9 rounded-full bg-[#0e0e0e] text-[#e3ee32] font-bold text-sm flex items-center justify-center shrink-0">
        {user.name.charAt(0).toUpperCase()}
      </span>
      <div className="min-w-0">
        <div className="text-sm font-semibold truncate">{user.name}</div>
        <div className="text-xs text-[#7a7a73] truncate">{role} · {user.email}</div>
      </div>
    </div>
  );
}

/**
 * Dashboard side panel: a fixed, full-height column on desktop and a
 * slide-in menu on phones and tablets.
 */
export function DashboardSidebar({ user, active }: { user: SidebarUser; active: NavKey }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const current = groupsFor(user).flatMap((g) => g.items).find((i) => i.key === active);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      {/* Desktop: dedicated column, stays put while the page scrolls */}
      <aside className="hidden lg:flex flex-col w-[264px] shrink-0 border-r border-[#e7e7e1] bg-white sticky top-[var(--nav-h)] h-[calc(100dvh-var(--nav-h))]">
        <div className="flex-1 overflow-y-auto px-4 pt-6 pb-4">
          <NavList user={user} active={active} />
        </div>
        <div className="p-4 border-t border-[#f0f0ea]">
          <UserCard user={user} />
        </div>
      </aside>

      {/* Phones and tablets: bar with a menu button */}
      <div className="lg:hidden sticky top-[var(--nav-h)] z-30 flex items-center gap-3 h-12 px-4 sm:px-5 border-b border-[#e7e7e1] bg-white/95 backdrop-blur">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={open}
          aria-controls="dashboard-drawer"
          className="inline-flex items-center gap-2 h-10 px-3 -ml-3 rounded-lg text-sm font-semibold hover:bg-[#f4f4ef]"
        >
          <Menu className="w-[18px] h-[18px]" aria-hidden /> Menu
        </button>
        {current && (
          <span className="text-sm text-[#595954] truncate">
            <span className="text-[#c4c4bd] mr-2">/</span>
            {current.label}
          </span>
        )}
      </div>

      {open && (
        <div className="lg:hidden fixed inset-0 z-[60]" key={pathname}>
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-[#0e0e0e]/30" onClick={() => setOpen(false)} />
          <div
            id="dashboard-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Dashboard menu"
            className="absolute left-0 top-0 bottom-0 w-[288px] max-w-[85vw] bg-white shadow-[12px_0_40px_rgba(0,0,0,0.15)] flex flex-col pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
          >
            <div className="flex items-center justify-between h-16 px-4 border-b border-[#f0f0ea]">
              <span className="text-sm font-bold">Menu</span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close menu"
                className="w-10 h-10 inline-flex items-center justify-center rounded-lg hover:bg-[#f4f4ef]"
              >
                <X className="w-4 h-4" aria-hidden />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-4 py-5">
              <NavList user={user} active={active} onNavigate={() => setOpen(false)} />
            </div>
            <div className="p-4 border-t border-[#f0f0ea]">
              <UserCard user={user} />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
