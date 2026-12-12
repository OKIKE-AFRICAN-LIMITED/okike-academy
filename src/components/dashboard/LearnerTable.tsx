import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { LearnerRow } from "@/lib/db";
import { timeAgo } from "@/components/ui";

/** Learners with their activity (staff only). Admins get a link to each student. */
export function LearnerTable({ learners, linkToDetails = false }: { learners: LearnerRow[]; linkToDetails?: boolean }) {
  if (learners.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[#e7e7e1] bg-white p-8 text-center text-sm text-[#595954]">
        No learners yet. Students appear here the first time they open a course.
      </div>
    );
  }
  return (
    <div className="rounded-xl bg-white border border-[#e7e7e1] overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs font-medium text-[#7a7a73] bg-[#fafaf7] border-b border-[#f0f0ea]">
              <th className="px-5 py-3.5">Learner</th>
              <th className="px-3 py-3.5">Courses</th>
              <th className="px-3 py-3.5">Lessons done</th>
              <th className="px-3 py-3.5">Last active</th>
              {linkToDetails && <th className="px-5 py-3.5"><span className="sr-only">Open</span></th>}
            </tr>
          </thead>
          <tbody>
            {learners.map((l) => (
              <tr key={l.userId} className="border-b border-[#f0f0ea] last:border-0 hover:bg-[#fafaf7]">
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <span className="w-9 h-9 rounded-full bg-[#f4f4ef] font-bold flex items-center justify-center shrink-0">
                      {l.name.charAt(0).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        {linkToDetails ? (
                          <Link href={`/admin/students/${l.userId}`} className="font-bold truncate hover:underline underline-offset-4">
                            {l.name}
                          </Link>
                        ) : (
                          <span className="font-bold truncate">{l.name}</span>
                        )}
                        {l.suspended && (
                          <span className="rounded-md bg-[#fff0f0] px-1.5 py-0.5 text-[11px] font-semibold text-[#9b1c1c]">
                            Suspended
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#595954] truncate">{l.email}</div>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-3.5 font-semibold">{l.coursesStarted}</td>
                <td className="px-3 py-3.5 font-semibold">{l.lessonsCompleted}</td>
                <td className="px-3 py-3.5 text-[#595954] whitespace-nowrap">{timeAgo(l.lastActiveAt)}</td>
                {linkToDetails && (
                  <td className="px-5 py-3.5 text-right">
                    <Link
                      href={`/admin/students/${l.userId}`}
                      aria-label={`Open ${l.name}`}
                      className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#595954] hover:bg-[#f2f2ec] hover:text-[#0e0e0e]"
                    >
                      <ChevronRight className="w-4 h-4" aria-hidden />
                    </Link>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
