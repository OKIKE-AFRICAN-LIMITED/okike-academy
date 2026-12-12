import Link from "next/link";
import { listCourses } from "@/lib/db";
import { videoPosterUrl } from "@/lib/media";
import { PublishToggle } from "@/components/PublishToggle";
import { requireStaffPage } from "@/lib/auth";
import { ArrowUpRight, Film, PlusCircle, Settings2 } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Studio · Okike Academy",
};

export default async function StudioPage() {
  await requireStaffPage("/studio");
  const courses = await listCourses({ includeDrafts: true });
  const publishedCount = courses.filter((c) => c.published).length;

  return (
    <main className="flex-1 bg-[#ffffff] text-[#0e0e0e]">
      <section className="bg-[#f7f7f2] border-b border-[#d9d9d4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 flex flex-wrap items-end justify-between gap-6">
          <div>
            <div className="font-mono text-xs uppercase tracking-widest text-[#595954] mb-2">
              Course Studio
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-[-0.03em]">
              Manage courses
            </h1>
            <p className="text-sm text-[#595954] mt-2 max-w-xl">
              Only published courses appear in the public catalog. New AI-built
              courses start as drafts so you can review them first.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/video-studio"
              className="inline-flex items-center gap-1.5 h-11 px-4 border border-[#0e0e0e] bg-[#ffffff] hover:bg-[#f0f0ea] text-sm font-semibold"
            >
              <Film className="w-4 h-4" aria-hidden /> Video queue
            </Link>
            <Link
              href="/create"
              className="inline-flex items-center gap-1.5 h-11 px-4 bg-[#e3ee32] hover:bg-[#d8e324] border border-[#0e0e0e] text-sm font-bold"
            >
              <PlusCircle className="w-4 h-4" aria-hidden /> Build a course
            </Link>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="font-mono text-xs uppercase tracking-widest text-[#595954] mb-4">
          {courses.length} courses · {publishedCount} published ·{" "}
          {courses.length - publishedCount} drafts
        </div>

        <ul className="border-t border-[#d9d9d4]">
          {courses.map((course) => {
            const poster = videoPosterUrl(course.coverVideoUrl, {
              width: 320,
              height: 180,
            });
            return (
              <li
                key={course.id}
                className="border-b border-[#d9d9d4] py-4 flex flex-wrap sm:flex-nowrap items-center gap-4"
              >
                <div className="w-32 aspect-video bg-[#0e0e0e] shrink-0 overflow-hidden">
                  {poster && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={poster} alt="" loading="lazy" className="w-full h-full object-cover" />
                  )}
                </div>
                <div className="flex-1 min-w-[200px]">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span
                      className={`font-mono text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 border ${
                        course.published
                          ? "bg-[#e3ee32] border-[#0e0e0e]"
                          : "bg-[#f7f7f2] border-[#c7c7bf] text-[#595954]"
                      }`}
                    >
                      {course.published ? "Published" : "Draft"}
                    </span>
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[#595954]">
                      {course.moduleCount} classes · {course.lessonCount} lessons ·{" "}
                      {course.readyVideos}/{course.lessonCount} videos
                    </span>
                  </div>
                  <div className="font-bold leading-snug">{course.title}</div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    href={`/courses/${course.id}?studio=1`}
                    className="inline-flex items-center gap-1.5 h-10 px-3.5 border border-[#d9d9d4] hover:border-[#0e0e0e] text-xs font-semibold"
                  >
                    <Settings2 className="w-3.5 h-3.5" aria-hidden /> Edit
                  </Link>
                  <Link
                    href={`/courses/${course.id}`}
                    className="inline-flex items-center gap-1.5 h-10 px-3.5 border border-[#d9d9d4] hover:border-[#0e0e0e] text-xs font-semibold"
                  >
                    Preview <ArrowUpRight className="w-3.5 h-3.5" aria-hidden />
                  </Link>
                  <PublishToggle courseId={course.id} published={course.published} />
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}
