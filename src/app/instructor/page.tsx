import Link from "next/link";
import { requireStaffPage } from "@/lib/auth";
import { getCourseTeachingStats, listLearners } from "@/lib/db";
import { DashboardShell, DashHeader } from "@/components/dashboard/DashboardShell";
import { CourseTable } from "@/components/dashboard/CourseTable";
import { LearnerTable } from "@/components/dashboard/LearnerTable";
import { SectionTitle, StatCard, StatGrid, btn } from "@/components/ui";
import { BarChart3, Clapperboard, Layers, PlusCircle, Users } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Instructor dashboard · Okike Academy" };

export default async function InstructorDashboard() {
  const user = await requireStaffPage("/instructor");
  const [courses, learners] = await Promise.all([getCourseTeachingStats(), listLearners(10)]);

  const published = courses.filter((c) => c.published);
  const learnersStarted = published.reduce((n, c) => n + c.learnersStarted, 0);
  const finished = published.reduce((n, c) => n + c.learnersFinished, 0);
  const avg = published.length
    ? Math.round(published.reduce((n, c) => n + c.averageProgress, 0) / published.length)
    : 0;

  return (
    <DashboardShell user={user} active="instructor">
      <DashHeader
        title="Instructor dashboard"
        subtitle="Your courses, how students are getting on, and the tools to publish more."
        actions={
          <>
            <Link href="/video-studio" className={btn.soft}>
              <Clapperboard className="w-4 h-4" aria-hidden /> Video queue
            </Link>
            <Link href="/create" className={btn.dark}>
              <PlusCircle className="w-4 h-4" aria-hidden /> Build a course
            </Link>
          </>
        }
      />

      <StatGrid>
        <StatCard label="Published courses" value={published.length} hint={`${courses.length - published.length} drafts`} icon={<Layers className="w-4 h-4" aria-hidden />} />
        <StatCard accent label="Enrolments" value={learnersStarted} hint="students who started a course" icon={<Users className="w-4 h-4" aria-hidden />} />
        <StatCard label="Average progress" value={`${avg}%`} hint="across published courses" icon={<BarChart3 className="w-4 h-4" aria-hidden />} />
        <StatCard label="Course completions" value={finished} hint="students who finished" />
      </StatGrid>

      <section>
        <SectionTitle title="Courses" />
        <CourseTable courses={courses} />
      </section>

      <section>
        <SectionTitle title="Recent learners" />
        <LearnerTable learners={learners} />
      </section>
    </DashboardShell>
  );
}
