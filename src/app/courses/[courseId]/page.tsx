import { notFound } from "next/navigation";
import { getCourseById } from "@/lib/db";
import { CoursePlayer } from "@/components/CoursePlayer";
import { requireUserPage } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function CoursePage({
  params,
  searchParams,
}: {
  params: Promise<{ courseId: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { courseId } = await params;
  const query = await searchParams;
  const user = await requireUserPage(`/courses/${courseId}`);
  const course = await getCourseById(courseId, user.id);

  // Drafts are only visible to admins and instructors.
  if (!course || (!course.published && !user.isStaff)) {
    notFound();
  }

  // ?studio=1 shows the builder tools (video generation, scripts, QA review).
  const studioMode = query.studio === "1" && user.isStaff;
  // ?class=N opens the course at the start of class N.
  const classNumber = Number(query.class);
  const startModule =
    Number.isInteger(classNumber) && classNumber >= 1
      ? course.modules[classNumber - 1]
      : undefined;

  return (
    <CoursePlayer
      initialCourse={course}
      studioMode={studioMode}
      startLessonId={startModule?.lessons[0]?.id}
    />
  );
}
