import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireAdminPage } from "@/lib/auth";
import { getLearner, getLearnerProgress } from "@/lib/db";
import { getRolesFor } from "@/lib/team";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ProgressBar, SectionTitle, StatCard, StatGrid, timeAgo } from "@/components/ui";
import { ResetProgress, SuspendControl } from "@/components/admin/StudentActions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Student · Okike Academy" };

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export default async function StudentPage({ params }: { params: Promise<{ userId: string }> }) {
  const { userId } = await params;
  const user = await requireAdminPage(`/admin/students/${userId}`);
  const [learner, progress, roles] = await Promise.all([getLearner(userId), getLearnerProgress(userId), getRolesFor(userId)]);
  if (!learner) notFound();

  const lessonsDone = progress.reduce((n, c) => n + c.completedLessons, 0);
  const finished = progress.filter((c) => c.lessonCount > 0 && c.completedLessons >= c.lessonCount).length;
  const roleLabel = roles.includes("admin") ? "Admin" : roles.includes("instructor") ? "Instructor" : "Student";

  return (
    <DashboardShell user={user} active="students">
      <div>
        <Link href="/admin/students" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#595954] hover:text-[#0e0e0e]">
          <ArrowLeft className="w-4 h-4" aria-hidden /> All students
        </Link>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <span className="w-14 h-14 rounded-full bg-[#0e0e0e] text-[#e3ee32] text-xl font-bold flex items-center justify-center">
            {learner.name.charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-[26px] font-bold tracking-[-0.03em]">{learner.name}</h1>
              <span className="rounded-md bg-[#f4f4ef] px-2 py-0.5 text-[11px] font-semibold">{roleLabel}</span>
              {learner.suspended && (
                <span className="rounded-md bg-[#fff0f0] px-2 py-0.5 text-[11px] font-semibold text-[#9b1c1c]">Suspended</span>
              )}
            </div>
            <p className="text-sm text-[#595954]">
              {learner.email} · joined {fmtDate(learner.firstSeenAt)} · last seen {timeAgo(learner.lastSeenAt)}
            </p>
          </div>
        </div>
      </div>

      <StatGrid>
        <StatCard label="Courses started" value={progress.length} />
        <StatCard accent label="Lessons completed" value={lessonsDone} />
        <StatCard label="Courses finished" value={finished} />
        <StatCard label="Last active" value={timeAgo(progress[0]?.lastActivityAt || learner.lastSeenAt)} />
      </StatGrid>

      <section>
        <SectionTitle
          title="Progress by course"
          action={progress.length > 1 ? <ResetProgress userId={userId} /> : undefined}
        />
        {progress.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#e7e7e1] bg-white p-8 text-center text-sm text-[#595954]">
            {learner.name} hasn’t completed any lessons yet.
          </div>
        ) : (
          <div className="space-y-4">
            {progress.map((c) => {
              const pct = c.lessonCount ? Math.round((c.completedLessons / c.lessonCount) * 100) : 0;
              return (
                <article key={c.courseId} className="rounded-xl border border-[#e7e7e1] bg-white">
                  <header className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-[#f0f0ea]">
                    <div className="min-w-0">
                      <h3 className="font-bold">{c.title}</h3>
                      <p className="text-xs text-[#7a7a73]">
                        {c.completedLessons}/{c.lessonCount} lessons · {pct}%
                        {c.lastActivityAt ? ` · last lesson ${timeAgo(c.lastActivityAt)}` : ""}
                        {!c.published ? " · draft course" : ""}
                      </p>
                    </div>
                    <ResetProgress userId={userId} courseId={c.courseId} courseTitle={c.title} />
                  </header>
                  <ul className="px-5 py-3 grid gap-2.5 sm:grid-cols-2">
                    {c.classes.map((cl, i) => {
                      const cp = cl.lessonCount ? (cl.completedLessons / cl.lessonCount) * 100 : 0;
                      return (
                        <li key={cl.id} className="text-sm">
                          <div className="flex items-center justify-between gap-3">
                            <span className="truncate">
                              <span className="text-[#9a9a93] mr-1.5">{i + 1}.</span>
                              {cl.title}
                            </span>
                            <span className="text-xs font-semibold text-[#595954] shrink-0">
                              {cl.completedLessons}/{cl.lessonCount}
                            </span>
                          </div>
                          <ProgressBar value={cp} label={`${cl.title} progress`} className="mt-1.5" />
                        </li>
                      );
                    })}
                  </ul>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="rounded-xl border border-[#e7e7e1] bg-white p-5 space-y-3">
        <h2 className="text-base font-bold">Access</h2>
        <p className="text-sm text-[#595954]">
          {learner.suspended
            ? `Suspended${learner.suspendedAt ? ` on ${fmtDate(learner.suspendedAt)}` : ""}. They see a notice instead of courses.`
            : "This student can open every published course."}
        </p>
        <SuspendControl
          userId={userId}
          name={learner.name}
          suspended={learner.suspended}
          isStaff={roles.includes("admin") || roles.includes("instructor")}
          isSelf={userId === user.id}
        />
      </section>
    </DashboardShell>
  );
}
