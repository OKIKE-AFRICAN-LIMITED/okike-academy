import Link from "next/link";
import { requireStaffPage } from "@/lib/auth";
import { getCourseTeachingStats } from "@/lib/db";
import { DashboardShell, DashHeader } from "@/components/dashboard/DashboardShell";
import { CourseTable } from "@/components/dashboard/CourseTable";
import { btn } from "@/components/ui";
import { PlusCircle } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Courses · Okike Academy" };

export default async function AdminCoursesPage() {
  const user = await requireStaffPage("/admin/courses");
  const courses = await getCourseTeachingStats();
  return (
    <DashboardShell user={user} active="courses">
      <DashHeader
        title="Courses"
        subtitle="Open a course to edit its details, classes, lessons, quizzes and videos."
        actions={
          <Link href="/create" className={btn.dark}>
            <PlusCircle className="w-4 h-4" aria-hidden /> Build a course
          </Link>
        }
      />
      <CourseTable courses={courses} />
    </DashboardShell>
  );
}
