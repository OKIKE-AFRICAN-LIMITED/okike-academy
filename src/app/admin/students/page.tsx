import { requireAdminPage } from "@/lib/auth";
import { listLearners } from "@/lib/db";
import { DashboardShell, DashHeader } from "@/components/dashboard/DashboardShell";
import { LearnerTable } from "@/components/dashboard/LearnerTable";
import { Search } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Students · Okike Academy" };

export default async function StudentsPage({ searchParams }: { searchParams: Promise<{ q?: string; show?: string }> }) {
  const user = await requireAdminPage("/admin/students");
  const { q = "", show = "all" } = await searchParams;
  const all = await listLearners(1000);
  const term = q.trim().toLowerCase();
  const learners = all.filter(
    (l) =>
      (!term || l.name.toLowerCase().includes(term) || l.email.toLowerCase().includes(term)) &&
      (show !== "suspended" || l.suspended)
  );
  const suspendedCount = all.filter((l) => l.suspended).length;
  const filters = [
    { key: "all", label: `All (${all.length})` },
    { key: "suspended", label: `Suspended (${suspendedCount})` },
  ];

  return (
    <DashboardShell user={user} active="students">
      <DashHeader title="Students" subtitle="Everyone who has opened the academy. Open a student to see their progress, reset it or suspend them." />
      <div className="flex flex-wrap items-center gap-3">
        <form className="relative flex-1 min-w-[220px] max-w-md" role="search">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#7a7a73]" aria-hidden />
          <label htmlFor="student-q" className="sr-only">
            Search students
          </label>
          <input
            id="student-q"
            name="q"
            defaultValue={q}
            placeholder="Search by name or email"
            className="w-full h-10 pl-9 pr-3 rounded-lg border border-[#d9d9d3] bg-white text-sm focus:outline-none focus-visible:border-[#0e0e0e]"
          />
          {show !== "all" && <input type="hidden" name="show" value={show} />}
        </form>
        <div className="flex rounded-lg bg-[#f4f4ef] p-0.5 text-[13px] font-semibold">
          {filters.map((f) => (
            <a
              key={f.key}
              href={`/admin/students?${new URLSearchParams({ ...(q ? { q } : {}), ...(f.key !== "all" ? { show: f.key } : {}) })}`}
              aria-current={show === f.key ? "page" : undefined}
              className={`h-9 px-3 inline-flex items-center rounded-md ${show === f.key ? "bg-white shadow-sm" : "text-[#595954]"}`}
            >
              {f.label}
            </a>
          ))}
        </div>
      </div>
      {learners.length === 0 && all.length > 0 ? (
        <div className="rounded-xl border border-dashed border-[#e7e7e1] bg-white p-8 text-center text-sm text-[#595954]">
          No students match your search.
        </div>
      ) : (
        <LearnerTable learners={learners} linkToDetails />
      )}
    </DashboardShell>
  );
}
