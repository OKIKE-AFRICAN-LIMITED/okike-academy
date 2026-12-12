"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, LayoutDashboard, LogOut } from "lucide-react";

const STUDIO_PATHS = ["/studio", "/create", "/video-studio"];

export interface NavUser {
  name: string;
  email: string;
  isStaff: boolean;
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

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="inline-flex items-center gap-2 h-10 pl-1 pr-2 border border-[#d9d9d4] hover:border-[#0e0e0e] bg-[#ffffff]"
      >
        <span className="w-8 h-8 bg-[#0e0e0e] text-[#e3ee32] font-bold text-sm flex items-center justify-center" aria-hidden>
          {initial}
        </span>
        <span className="hidden sm:block text-sm font-semibold max-w-[140px] truncate">{user.name}</span>
        <ChevronDown className="w-4 h-4" aria-hidden />
        <span className="sr-only">Account menu</span>
      </button>
      {open && (
        <div role="menu" className="absolute right-0 mt-2 w-64 bg-[#ffffff] border border-[#0e0e0e] shadow-[4px_4px_0_#0e0e0e] z-50">
          <div className="px-4 py-3 border-b border-[#d9d9d4]">
            <div className="font-bold text-sm truncate">{user.name}</div>
            <div className="text-xs text-[#595954] truncate">{user.email}</div>
          </div>
          <form action="/auth/signout" method="post">
            <button
              type="submit"
              role="menuitem"
              className="w-full flex items-center gap-2 px-4 py-3 text-sm font-semibold hover:bg-[#f7f7f2] text-left"
            >
              <LogOut className="w-4 h-4" aria-hidden /> Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export function Navbar({ user }: { user: NavUser | null }) {
  const pathname = usePathname();
  const inStudio = STUDIO_PATHS.some((p) => pathname.startsWith(p));
  const onCourses = !inStudio;

  return (
    <header className="sticky top-0 z-50 bg-[#ffffff] text-[#0e0e0e] border-b border-[#d9d9d4]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link
          href="/"
          className="flex items-center gap-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0e0e0e]"
        >
          <span className="inline-flex items-center justify-center w-9 h-9 bg-[#0e0e0e] p-1.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/okike-logo.png" alt="" className="w-full h-full object-contain" />
          </span>
          <span className="leading-none">
            <span className="block font-extrabold text-base tracking-[-0.03em] uppercase">
              Okike Academy
            </span>
            <span className="hidden sm:block font-mono text-[10px] uppercase tracking-widest text-[#595954] mt-0.5">
              {inStudio ? "Course Studio" : "Video Courses"}
            </span>
          </span>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2" aria-label="Main">
          <Link
            href="/"
            aria-current={onCourses ? "page" : undefined}
            className={`hidden sm:inline-block px-3.5 py-2.5 text-sm font-medium transition-colors border-b-2 ${
              onCourses
                ? "border-[#0e0e0e] text-[#0e0e0e]"
                : "border-transparent text-[#595954] hover:text-[#0e0e0e]"
            }`}
          >
            Courses
          </Link>
          {user?.isStaff && (
            <Link
              href="/studio"
              aria-current={inStudio ? "page" : undefined}
              className={`inline-flex items-center gap-1.5 h-10 px-3.5 text-sm font-semibold border transition-colors ${
                inStudio
                  ? "bg-[#0e0e0e] text-[#ffffff] border-[#0e0e0e]"
                  : "bg-[#ffffff] text-[#0e0e0e] border-[#d9d9d4] hover:border-[#0e0e0e]"
              }`}
            >
              <LayoutDashboard className="w-4 h-4" aria-hidden />
              Studio
            </Link>
          )}
          {user ? (
            <UserMenu user={user} />
          ) : (
            <Link
              href={`/login?next=${encodeURIComponent(pathname)}`}
              className="inline-flex items-center h-10 px-4 bg-[#e3ee32] hover:bg-[#d8e324] border border-[#0e0e0e] text-sm font-bold"
            >
              Sign in
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
