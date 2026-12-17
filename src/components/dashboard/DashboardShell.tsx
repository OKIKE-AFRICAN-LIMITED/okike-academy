import type { ReactNode } from "react";
import type { CurrentUser } from "@/lib/auth";
import { DashboardSidebar, type NavKey } from "./DashboardSidebar";

export type { NavKey };

/** Dashboard layout: dedicated side panel on the left, page content on the right. */
export function DashboardShell({
  user,
  active,
  children,
}: {
  user: CurrentUser;
  active: NavKey;
  children: ReactNode;
}) {
  return (
    <div className="flex-1 flex flex-col lg:flex-row bg-[#fafaf7]">
      <DashboardSidebar
        user={{ name: user.name, email: user.email, isStaff: user.isStaff, isAdmin: user.isAdmin }}
        active={active}
      />
      <main className="flex-1 min-w-0">
        <div className="max-w-[1120px] mx-auto px-4 sm:px-5 lg:px-10 py-6 sm:py-8 lg:py-10 space-y-8">{children}</div>
      </main>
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
      <div className="min-w-0">
        <h1 className="text-[24px] sm:text-[28px] font-bold tracking-[-0.03em]">{title}</h1>
        {subtitle && <p className="mt-1 text-[15px] text-[#595954]">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
