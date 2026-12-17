"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  BookOpen,
  ChevronDown,
  GraduationCap,
  LogOut,
  Search,
  ShieldCheck,
} from "lucide-react";

export interface NavUser {
  name: string;
  email: string;
  isStaff: boolean;
  isAdmin: boolean;
}

function UserMenu({ user }: { user: NavUser }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const initial = (user.name || user.email).trim().charAt(0).toUpperCase();
  const item =
    "flex items-center gap-2.5 mx-1.5 px-2.5 py-2 rounded-md text-sm font-medium text-[#0e0e0e] hover:bg-[#f4f4ef]";

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="inline-flex items-center gap-1.5 h-10 pl-1 pr-2 rounded-lg hover:bg-[#f2f2ec] transition-colors"
      >
        <span
          className="w-7 h-7 rounded-full bg-[#0e0e0e] text-[#e3ee32] font-bold text-xs flex items-center justify-center"
          aria-hidden
        >
          {initial}
        </span>
        <span className="hidden md:block text-sm font-semibold max-w-[120px] truncate">
          {user.name.split(" ")[0]}
        </span>
        <ChevronDown className="w-4 h-4" aria-hidden />
        <span className="sr-only">Account menu</span>
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-64 max-w-[calc(100vw-2rem)] rounded-xl bg-white border border-[#e7e7e1] shadow-[0_12px_32px_rgba(14,14,14,0.12)] py-1.5 z-50"
        >
          <div className="px-4 pt-2.5 pb-3 mb-1 border-b border-[#f0f0ea]">
            <div className="font-bold text-sm truncate">{user.name}</div>
            <div className="text-xs text-[#7a7a73] truncate">{user.email}</div>
            <div className="mt-2 flex gap-1.5">
              <span className="rounded-md bg-[#e3ee32] text-[#0e0e0e] px-1.5 py-0.5 text-[11px] font-semibold">
                {user.isAdmin ? "Admin" : user.isStaff ? "Instructor" : "Student"}
              </span>
            </div>
          </div>
          <Link href="/dashboard" role="menuitem" className={item} onClick={() => setOpen(false)}>
            <BookOpen className="w-4 h-4" aria-hidden /> My learning
          </Link>
          {user.isStaff && (
            <Link href="/instructor" role="menuitem" className={item} onClick={() => setOpen(false)}>
              <GraduationCap className="w-4 h-4" aria-hidden /> Instructor dashboard
            </Link>
          )}
          {user.isAdmin && (
            <Link href="/admin" role="menuitem" className={item} onClick={() => setOpen(false)}>
              <ShieldCheck className="w-4 h-4" aria-hidden /> Admin dashboard
            </Link>
          )}
          <form
            action="/auth/signout"
            method="post"
            className="border-t border-[#f0f0ea] mt-1 pt-1"
            onSubmit={() => {
              // Forget saved copies of this person's pages (used by the installed app when offline).
              if ("caches" in window) {
                caches.keys().then((keys) => keys.filter((k) => k.endsWith("-pages")).forEach((k) => caches.delete(k)));
              }
            }}
          >
            <button type="submit" role="menuitem" className={`${item} w-[calc(100%-0.75rem)] text-left`}>
              <LogOut className="w-4 h-4" aria-hidden /> Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

function SearchBox() {
  const params = useSearchParams();
  return (
    <form action="/" method="get" role="search" className="hidden lg:block w-64">
      <label className="relative block">
        <span className="sr-only">Search courses</span>
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#7a7a73]" aria-hidden />
        <input
          name="q"
          defaultValue={params.get("q") ?? ""}
          placeholder="Search courses"
          className="w-full h-9 pl-9 pr-3 rounded-lg bg-[#f4f4ef] border border-transparent text-sm text-[#0e0e0e] placeholder:text-[#8a8a83] focus:outline-none focus:border-[#0e0e0e] focus:bg-white"
        />
      </label>
    </form>
  );
}

export function Navbar({ user }: { user: NavUser | null }) {
  const pathname = usePathname();
  // Dashboard pages have a full-height sidebar, so the bar spans the full width to line up with it.
  const isDashboard = ["/dashboard", "/instructor", "/admin"].some((p) => pathname.startsWith(p));
  const links = [
    { href: "/", label: "Courses", show: true },
    { href: "/dashboard", label: "My learning", show: !!user },
    { href: "/instructor", label: "Teach", show: !!user?.isStaff },
    { href: "/admin", label: "Admin", show: !!user?.isAdmin },
  ].filter((l) => l.show);

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-[#e7e7e1] pt-[env(safe-area-inset-top)]">
      <div
        className={`${
          isDashboard ? "max-w-none lg:pl-6 lg:pr-8" : "max-w-[1200px] lg:px-8"
        } mx-auto px-4 sm:px-5 h-16 flex items-center gap-4 sm:gap-8`}
      >
        <Link
          href="/"
          className="flex items-center gap-2.5 shrink-0 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0e0e0e]"
          aria-label="Okike Academy home"
        >
          <span className="w-8 h-8 rounded-lg bg-[#0e0e0e] p-1.5 flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/okike-logo.png" alt="" className="w-full h-full object-contain" />
          </span>
          <span className="text-[15px] font-bold tracking-[-0.02em] whitespace-nowrap">
            Okike <span className="hidden min-[400px]:inline font-medium text-[#595954]">Academy</span>
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-1 h-full" aria-label="Main">
          {links.map((l) => {
            const active = l.href === "/" ? pathname === "/" : pathname.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={`relative flex items-center h-full px-3 text-sm font-medium transition-colors ${
                  active ? "text-[#0e0e0e]" : "text-[#595954] hover:text-[#0e0e0e]"
                }`}
              >
                {l.label}
                {active && <span className="absolute left-3 right-3 bottom-0 h-0.5 bg-[#0e0e0e]" aria-hidden />}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <SearchBox />
          {user ? (
            <UserMenu user={user} />
          ) : (
            <>
              <Link
                href={`/login?next=${encodeURIComponent(pathname)}`}
                className="inline-flex items-center h-10 px-2.5 sm:px-3 rounded-lg text-sm font-medium whitespace-nowrap hover:bg-[#f2f2ec]"
              >
                Log in
              </Link>
              <Link
                href={`/signup?next=${encodeURIComponent(pathname)}`}
                className="inline-flex items-center h-10 px-3 sm:px-4 rounded-lg bg-[#0e0e0e] hover:bg-[#2b2b28] text-white text-sm font-semibold whitespace-nowrap"
              >
                Join for free
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
