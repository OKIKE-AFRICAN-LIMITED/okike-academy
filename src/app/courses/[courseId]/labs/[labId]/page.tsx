import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock } from "lucide-react";
import { requireUserPage } from "@/lib/auth";
import { getCourseById, getLabProgressForCourse, touchLearner } from "@/lib/db";
import { getLabInfo } from "@/lib/labs/catalog";
import { buildLabInstance } from "@/lib/labs/engine";
import { LabRunner } from "@/components/labs/LabRunner";
import { TutorChat } from "@/components/tutor/TutorChat";
import { tutorEnabled } from "@/lib/tutor/providers";
import { Overline } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function LabPage({
  params,
}: {
  params: Promise<{ courseId: string; labId: string }>;
}) {
  const { courseId, labId } = await params;
  const user = await requireUserPage(`/courses/${courseId}/labs/${labId}`);
  const lab = getLabInfo(labId);
  if (!lab) notFound();

  const [course, progress] = await Promise.all([
    getCourseById(courseId),
    getLabProgressForCourse(user.id, lab.courseId),
    touchLearner(user),
  ]);
  // The lab must belong to this course, and drafts stay hidden from learners.
  if (!course || course.id !== lab.courseId || (!course.published && !user.isStaff)) {
    notFound();
  }

  const coursePath = `/courses/${course.slug || course.id}`;
  const instance = buildLabInstance(lab.id, user.id, 0);

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-24 pt-6 sm:pt-10">
      <Link
        href={`${coursePath}?class=${lab.classNumber}`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#595954] hover:text-[#0e0e0e]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden /> Back to Class {lab.classNumber}
      </Link>
      <div className="mt-5">
        <Overline>
          Hands-on lab · Class {lab.classNumber}: {lab.classTitle}
        </Overline>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#0e0e0e] sm:text-4xl">{lab.title}</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-[#595954]">{lab.blurb}</p>
        <p className="mt-2 inline-flex items-center gap-1.5 text-[13px] text-[#80807a]">
          <Clock className="h-4 w-4" aria-hidden /> About {lab.minutes} minutes ·{" "}
          <Link href={`${coursePath}/labs`} className="underline hover:text-[#0e0e0e]">
            All labs
          </Link>
        </p>
      </div>
      <div className="mt-8">
        <LabRunner lab={lab} initialInstance={instance} initialProgress={progress[lab.id] ?? null} />
      </div>
      {/* Hints only: the tutor never sees this lab's answers. */}
      {tutorEnabled(process.env) && (
        <TutorChat where={{ kind: "lab", labId: lab.id, label: `Lab · Class ${lab.classNumber}: ${lab.title}` }} />
      )}
    </main>
  );
}
