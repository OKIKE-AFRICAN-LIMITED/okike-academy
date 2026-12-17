import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2, Circle, Clock } from "lucide-react";
import { requireUserPage } from "@/lib/auth";
import { getCourseById, getLabProgressForCourse, touchLearner } from "@/lib/db";
import { labsForCourse } from "@/lib/labs/catalog";
import { Overline, ProgressBar } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function LabsIndexPage({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params;
  const user = await requireUserPage(`/courses/${courseId}/labs`);
  const [course] = await Promise.all([getCourseById(courseId), touchLearner(user)]);
  if (!course || (!course.published && !user.isStaff)) notFound();

  const labs = labsForCourse(course.id);
  if (labs.length === 0) notFound();
  const progress = await getLabProgressForCourse(user.id, course.id);
  const passed = labs.filter((l) => progress[l.id]?.passed).length;
  const coursePath = `/courses/${course.slug || course.id}`;

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-16 pt-6 sm:pt-10">
      <Link href={coursePath} className="inline-flex items-center gap-1.5 text-sm font-medium text-[#595954] hover:text-[#0e0e0e]">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Back to the course
      </Link>
      <Overline className="mt-5">{course.title}</Overline>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#0e0e0e] sm:text-4xl">Hands-on labs</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-[#595954]">
        One lab for each class, right in your browser. Each learner gets their own version, so work it out yourself. Score 70% or more to pass.
      </p>
      <div className="mt-5">
        <div className="mb-1.5 flex justify-between text-[13px] text-[#595954]">
          <span>Labs passed</span>
          <span>
            {passed} of {labs.length}
          </span>
        </div>
        <ProgressBar value={(passed / labs.length) * 100} label="Labs passed" />
      </div>
      <ol className="mt-8 grid gap-3">
        {labs.map((lab) => {
          const p = progress[lab.id];
          return (
            <li key={lab.id}>
              <Link
                href={`${coursePath}/labs/${lab.id}`}
                className="group flex items-center gap-4 rounded-xl border border-[#e7e7e1] bg-white p-4 transition-colors hover:border-[#0e0e0e]"
              >
                {p?.passed ? (
                  <CheckCircle2 className="h-6 w-6 shrink-0 text-[#0e0e0e]" aria-label="Passed" />
                ) : (
                  <Circle className="h-6 w-6 shrink-0 text-[#c9c9c2]" aria-label="Not passed yet" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] text-[#80807a]">Class {lab.classNumber}</span>
                  <span className="block text-[15px] font-semibold text-[#0e0e0e]">{lab.title}</span>
                  <span className="mt-0.5 block text-[13px] text-[#595954]">{lab.blurb}</span>
                  <span className="mt-1.5 flex flex-wrap gap-x-4 text-xs text-[#80807a]">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" aria-hidden /> {lab.minutes} min
                    </span>
                    {p ? (
                      <span>
                        Best: {p.bestScore} of {p.maxScore}
                      </span>
                    ) : null}
                  </span>
                </span>
                <ArrowRight className="h-5 w-5 shrink-0 text-[#80807a] group-hover:text-[#0e0e0e]" aria-hidden />
              </Link>
            </li>
          );
        })}
      </ol>
    </main>
  );
}
