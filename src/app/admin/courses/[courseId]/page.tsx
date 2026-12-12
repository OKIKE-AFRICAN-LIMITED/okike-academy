import { notFound } from "next/navigation";
import { requireStaffPage } from "@/lib/auth";
import { getCourseById } from "@/lib/db";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { CourseEditor } from "@/components/admin/CourseEditor";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ courseId: string }> }) {
  const course = await getCourseById((await params).courseId);
  return { title: `${course?.title ?? "Course"} · Manage · Okike Academy` };
}

export default async function ManageCoursePage({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params;
  const user = await requireStaffPage(`/admin/courses/${courseId}`);
  const course = await getCourseById(courseId);
  if (!course) notFound();
  return (
    <DashboardShell user={user} active="courses">
      <CourseEditor course={course} isAdmin={user.isAdmin} />
    </DashboardShell>
  );
}
