import Link from "next/link";
import { ArrowUpRight, Settings2 } from "lucide-react";
import type { CourseTeachingStats } from "@/lib/db";
import { PublishToggle } from "@/components/PublishToggle";
import { ProgressBar } from "@/components/ui";

/** Courses with learner numbers and publish/edit controls (staff only). */
export function CourseTable({ courses }: { courses: CourseTeachingStats[] }) {
  return (
    <div className="rounded-xl bg-white border border-[#e7e7e1] overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs font-medium text-[#7a7a73] bg-[#fafaf7] border-b border-[#f0f0ea]">
              <th className="px-5 py-3.5">Course</th>
              <th className="px-3 py-3.5">Learners</th>
              <th className="px-3 py-3.5">Finished</th>
              <th className="px-3 py-3.5 min-w-[160px]">Avg. progress</th>
              <th className="px-3 py-3.5">Videos</th>
              <th className="px-5 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {courses.map((c) => (
              <tr key={c.courseId} className="border-b border-[#f0f0ea] last:border-0 align-middle">
                <td className="px-5 py-4">
                  <div className="font-bold text-[#0e0e0e]">{c.title}</div>
                  <span
                    className={`mt-1 inline-block rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                      c.published ? "bg-[#e3ee32] text-[#0e0e0e]" : "bg-[#f7f7f2] text-[#595954]"
                    }`}
                  >
                    {c.published ? "Published" : "Draft"}
                  </span>
                </td>
                <td className="px-3 py-4 font-semibold">{c.learnersStarted}</td>
                <td className="px-3 py-4 font-semibold">{c.learnersFinished}</td>
                <td className="px-3 py-4">
                  <div className="flex items-center gap-2">
                    <ProgressBar value={c.averageProgress} label={`${c.title} average progress`} className="w-24" />
                    <span className="text-xs font-semibold text-[#595954]">{c.averageProgress}%</span>
                  </div>
                </td>
                <td className="px-3 py-4 text-[#595954] whitespace-nowrap">
                  {c.readyVideos}/{c.lessonCount}
                </td>
                <td className="px-5 py-4">
                  <div className="flex items-center justify-end gap-2">
                    <Link
                      href={`/courses/${c.courseId}?studio=1`}
                      className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[#e7e7e1] hover:border-[#0e0e0e] text-xs font-semibold"
                    >
                      <Settings2 className="w-3.5 h-3.5" aria-hidden /> Edit
                    </Link>
                    <Link
                      href={`/courses/${c.courseId}`}
                      className="inline-flex items-center gap-1 h-8 px-3 rounded-lg border border-[#e7e7e1] hover:border-[#0e0e0e] text-xs font-semibold"
                    >
                      View <ArrowUpRight className="w-3.5 h-3.5" aria-hidden />
                    </Link>
                    <PublishToggle courseId={c.courseId} published={c.published} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
