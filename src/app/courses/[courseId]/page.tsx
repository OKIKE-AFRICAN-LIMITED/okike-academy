import { notFound } from "next/navigation";
import { getCourseById, getLabProgressForCourse, touchLearner } from "@/lib/db";
import { labsForCourse } from "@/lib/labs/catalog";
import { CoursePlayer } from "@/components/CoursePlayer";
import { requireUserPage } from "@/lib/auth";
import { tutorEnabled } from "@/lib/tutor/providers";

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
  const [course] = await Promise.all([
    getCourseById(courseId, user.id),
    touchLearner(user),
  ]);

  // Drafts are only visible to admins and instructors.
  if (!course || (!course.published && !user.isStaff)) {
    notFound();
  }

  // Hands-on lab results, for courses that have labs.
  const labProgress =
    labsForCourse(course.id).length > 0 ? await getLabProgressForCourse(user.id, course.id) : {};

  // ?studio=1 shows the builder tools (video generation, scripts, QA review).
  const studioMode = query.studio === "1" && user.isStaff;
  // ?lesson=ID opens that lesson; ?class=N opens the start of class N.
  const classNumber = Number(query.class);
  const startModule =
    Number.isInteger(classNumber) && classNumber >= 1
      ? course.modules[classNumber - 1]
      : undefined;
  const lessonParam = typeof query.lesson === "string" ? query.lesson : undefined;

  return (
    <CoursePlayer
      initialCourse={course}
      studioMode={studioMode}
      startLessonId={lessonParam ?? startModule?.lessons[0]?.id}
      labProgress={labProgress}
      tutorEnabled={tutorEnabled(process.env)}
    />
  );
}
