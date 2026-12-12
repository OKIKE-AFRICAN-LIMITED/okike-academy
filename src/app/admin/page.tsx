import Link from "next/link";
import { requireAdminPage } from "@/lib/auth";
import { getCourseTeachingStats, getSiteTotals, listLearners } from "@/lib/db";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { DashboardShell, DashHeader } from "@/components/dashboard/DashboardShell";
import { CourseTable } from "@/components/dashboard/CourseTable";
import { LearnerTable } from "@/components/dashboard/LearnerTable";
import { SectionTitle, StatCard, StatGrid, btn } from "@/components/ui";
import { Activity, CheckCircle2, ExternalLink, Film, PlusCircle, Users } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin dashboard · Okike Academy" };

/** Admins and instructors from the shared Supabase roles (admin session + RLS). */
async function getTeam() {
  const supabase = await createSupabaseServerClient();
  const { data: roles } = await supabase
    .from("user_roles")
    .select("user_id, role")
    .in("role", ["admin", "instructor"]);
  const ids = [...new Set((roles ?? []).map((r) => r.user_id as string))];
  if (ids.length === 0) return [];
  const { data: profiles } = await supabase
    .from("profiles")
    .select("user_id, full_name, email")
    .in("user_id", ids);
  return ids
    .map((id) => {
      const p = profiles?.find((x) => x.user_id === id);
      const r = (roles ?? []).filter((x) => x.user_id === id).map((x) => x.role as string);
      return {
        id,
        name: (p?.full_name as string) || (p?.email as string) || "Unknown",
        email: (p?.email as string) || "",
        role: r.includes("admin") ? "Admin" : "Instructor",
      };
    })
    .sort((a, b) => (a.role === b.role ? a.name.localeCompare(b.name) : a.role === "Admin" ? -1 : 1));
}

export default async function AdminDashboard() {
  const user = await requireAdminPage("/admin");
  const [totals, courses, learners, team] = await Promise.all([
    getSiteTotals(),
    getCourseTeachingStats(),
    listLearners(200),
    getTeam(),
  ]);

  return (
    <DashboardShell user={user} active="admin">
      <DashHeader
        title="Admin dashboard"
        subtitle="Everything on Okike Academy: courses, students and your teaching team."
        actions={
          <Link href="/create" className={btn.dark}>
            <PlusCircle className="w-4 h-4" aria-hidden /> Build a course
          </Link>
        }
      />

      <StatGrid>
        <StatCard label="Students" value={totals.learners} hint="have opened the academy" icon={<Users className="w-4 h-4" aria-hidden />} />
        <StatCard accent label="Active this week" value={totals.activeLearners7d} icon={<Activity className="w-4 h-4" aria-hidden />} />
        <StatCard label="Lessons completed" value={totals.lessonsCompleted} icon={<CheckCircle2 className="w-4 h-4" aria-hidden />} />
        <StatCard
          label="Courses"
          value={`${totals.publishedCourses}/${totals.courses}`}
          hint={`published · ${totals.readyVideos}/${totals.lessons} videos ready`}
          icon={<Film className="w-4 h-4" aria-hidden />}
        />
      </StatGrid>

      <section>
        <SectionTitle title="Courses" />
        <CourseTable courses={courses} />
      </section>

      <div className="grid gap-5 2xl:grid-cols-[1.6fr_1fr]">
        <section>
          <SectionTitle title={`Students (${learners.length})`} />
          <LearnerTable learners={learners} />
        </section>

        <section>
          <SectionTitle
            title={`Teaching team (${team.length})`}
            action={
              <a
                href="https://okikeenterprises.com/admin/users"
                className="inline-flex items-center gap-1 text-xs font-bold hover:underline underline-offset-4"
              >
                Manage roles <ExternalLink className="w-3.5 h-3.5" aria-hidden />
              </a>
            }
          />
          <div className="rounded-xl bg-white border border-[#e7e7e1] divide-y divide-[#f0f0ea]">
            {team.map((m) => (
              <div key={m.id} className="flex items-center gap-3 px-5 py-3.5">
                <span className={`w-9 h-9 rounded-full font-bold flex items-center justify-center shrink-0 ${m.role === "Admin" ? "bg-[#0e0e0e] text-[#e3ee32]" : "bg-[#f4f4ef]"}`}>
                  {m.name.charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-sm truncate">{m.name}</div>
                  <div className="text-xs text-[#595954] truncate">{m.email}</div>
                </div>
                <span className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${m.role === "Admin" ? "bg-[#e3ee32]" : "bg-[#f7f7f2] text-[#595954]"}`}>
                  {m.role}
                </span>
              </div>
            ))}
            {team.length === 0 && (
              <div className="p-6 text-sm text-[#595954]">No admins or instructors found.</div>
            )}
          </div>
          <p className="mt-2 px-1 text-xs text-[#595954]">
            Roles come from your main Okike site, so changes there apply here too.
          </p>
        </section>
      </div>
    </DashboardShell>
  );
}
