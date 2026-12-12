import type { LearnerRow } from "@/lib/db";
import { timeAgo } from "@/components/ui";

/** Learners with their activity (staff only). */
export function LearnerTable({ learners }: { learners: LearnerRow[] }) {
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
              <th className="px-5 py-3.5">Last active</th>
            </tr>
          </thead>
          <tbody>
            {learners.map((l) => (
              <tr key={l.userId} className="border-b border-[#f0f0ea] last:border-0">
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <span className="w-9 h-9 rounded-full bg-[#f4f4ef] font-bold flex items-center justify-center shrink-0">
                      {l.name.charAt(0).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <div className="font-bold truncate">{l.name}</div>
                      <div className="text-xs text-[#595954] truncate">{l.email}</div>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-3.5 font-semibold">{l.coursesStarted}</td>
                <td className="px-3 py-3.5 font-semibold">{l.lessonsCompleted}</td>
                <td className="px-5 py-3.5 text-[#595954] whitespace-nowrap">{timeAgo(l.lastActiveAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
