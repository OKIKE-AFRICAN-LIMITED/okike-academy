import Link from "next/link";
import { getCourseById, listCourses } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { formatCourseLength, videoPosterUrl } from "@/lib/media";
import type { CourseSummary } from "@/lib/types";
import { ArrowRight, BookOpen, Clock, Layers, Play, PlayCircle } from "lucide-react";

export const dynamic = "force-dynamic";

function progressOf(course: CourseSummary) {
  return course.lessonCount > 0
    ? Math.round((course.completedLessons / course.lessonCount) * 100)
    : 0;
}

export default async function HomePage() {
  const user = await getCurrentUser();
  const courses = await listCourses({ userId: user?.id });
  // Feature the most complete course: the one with the most ready videos.
  const featuredSummary = [...courses].sort(
    (a, b) => b.readyVideos - a.readyVideos
  )[0];
  const featured = featuredSummary
    ? await getCourseById(featuredSummary.id, user?.id)
    : null;
  const featuredPoster = videoPosterUrl(featuredSummary?.coverVideoUrl, {
    width: 1280,
    height: 720,
  });
  const featuredProgress = featuredSummary ? progressOf(featuredSummary) : 0;

  return (
    <main className="flex-1 bg-[#ffffff] text-[#0e0e0e] flex flex-col">
      {/* Hero */}
      <section className="bg-[#f7f7f2] border-b border-[#d9d9d4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16 grid lg:grid-cols-[1.05fr_1fr] gap-10 lg:gap-14 items-center">
          <div>
            <div className="font-mono text-xs uppercase tracking-widest text-[#595954] mb-4 flex items-center gap-2">
              <span className="inline-block w-2 h-2 bg-[#e3ee32] border border-[#0e0e0e]" />
              <span>Okike Academy · Video courses</span>
            </div>
            <h1 className="text-4xl sm:text-6xl font-extrabold tracking-[-0.04em] leading-[0.98] text-[#0e0e0e] mb-6">
              Learn practical skills,{" "}
              <span className="bg-[#e3ee32] px-2 inline-block">one clear lesson</span>{" "}
              at a time.
            </h1>
            <p className="text-base sm:text-lg text-[#595954] max-w-xl leading-relaxed mb-8">
              Short, focused video lessons arranged into classes, so you always
              know what comes next. Watch at your own pace and pick up where you
              left off.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              {featured && (
                <Link
                  href={`/courses/${featured.id}`}
                  className="inline-flex items-center gap-2 h-12 px-6 bg-[#e3ee32] hover:bg-[#d8e324] border border-[#0e0e0e] text-[#0e0e0e] font-bold text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e0e0e]"
                >
                  <Play className="w-4 h-4" aria-hidden />
                  {featuredProgress > 0 ? "Continue learning" : "Start learning"}
                </Link>
              )}
              <a
                href="#courses"
                className="inline-flex items-center gap-2 h-12 px-6 border border-[#0e0e0e] bg-[#ffffff] hover:bg-[#f0f0ea] text-[#0e0e0e] font-semibold text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e0e0e]"
              >
                Browse courses
                <ArrowRight className="w-4 h-4" aria-hidden />
              </a>
            </div>
          </div>

          {featured && featuredSummary && (
            <Link
              href={`/courses/${featured.id}`}
              className="group block border border-[#0e0e0e] bg-[#0e0e0e] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0e0e0e]"
              aria-label={`Open ${featured.title}`}
            >
              <div className="relative aspect-video overflow-hidden bg-[#1c1c1a]">
                {featuredPoster ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={featuredPoster}
                    alt=""
                    className="w-full h-full object-cover opacity-90 group-hover:opacity-100 transition-opacity"
                  />
                ) : null}
                <span className="absolute inset-0 flex items-center justify-center">
                  <span className="w-16 h-16 bg-[#e3ee32] border border-[#0e0e0e] flex items-center justify-center group-hover:scale-105 transition-transform">
                    <Play className="w-7 h-7 text-[#0e0e0e] ml-1" aria-hidden />
                  </span>
                </span>
                <span className="absolute left-3 top-3 font-mono text-[11px] uppercase tracking-widest bg-[#0e0e0e] text-[#e3ee32] px-2 py-1">
                  Featured course
                </span>
              </div>
              <div className="px-5 py-4 text-[#f5f5f0] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-extrabold text-lg tracking-[-0.02em]">
                    {featured.title}
                  </div>
                  <div className="font-mono text-[11px] uppercase tracking-wider text-[#a6a69e] mt-0.5">
                    {featured.modules.length} classes · {featuredSummary.lessonCount} lessons
                    {formatCourseLength(featured.estimatedHours) &&
                      ` · ${formatCourseLength(featured.estimatedHours)}`}
                  </div>
                </div>
                <span className="font-mono text-[11px] uppercase tracking-wider text-[#e3ee32]">
                  {featured.level}
                </span>
              </div>
            </Link>
          )}
        </div>
      </section>

      {/* Featured course syllabus */}
      {featured && featured.modules.length > 0 && (
        <section className="border-b border-[#d9d9d4]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
              <div>
                <div className="font-mono text-xs uppercase tracking-widest text-[#595954] mb-1">
                  What you&apos;ll learn
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-[-0.03em]">
                  {featured.title}
                </h2>
              </div>
              <Link
                href={`/courses/${featured.id}`}
                className="inline-flex items-center gap-1.5 text-sm font-semibold underline-offset-4 hover:underline"
              >
                View all lessons <ArrowRight className="w-4 h-4" aria-hidden />
              </Link>
            </div>
            <ol className="grid sm:grid-cols-2 lg:grid-cols-3 border-t border-l border-[#d9d9d4]">
              {featured.modules.map((mod, idx) => {
                const done = mod.lessons.filter((l) => l.completed).length;
                return (
                  <li
                    key={mod.id}
                    className="border-r border-b border-[#d9d9d4] bg-[#ffffff]"
                  >
                    <Link
                      href={`/courses/${featured.id}?class=${idx + 1}`}
                      className="flex gap-4 p-5 h-full hover:bg-[#f7f7f2] transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#0e0e0e]"
                    >
                      <span className="font-mono text-sm font-bold text-[#0e0e0e] bg-[#e3ee32] border border-[#0e0e0e] w-9 h-9 shrink-0 flex items-center justify-center">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <span className="min-w-0">
                        <span className="block font-bold leading-snug">
                          {mod.title.replace(/^Class \d+:\s*/i, "")}
                        </span>
                        <span className="block font-mono text-[11px] uppercase tracking-wider text-[#595954] mt-1">
                          {mod.lessons.length} lessons
                          {done > 0 && ` · ${done} done`}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>
      )}

      {/* Catalog */}
      <section
        id="courses"
        className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-12 scroll-mt-20"
      >
        <div className="pb-6 border-b border-[#d9d9d4] mb-8">
          <div className="font-mono text-xs uppercase tracking-widest text-[#595954] mb-1">
            Catalog · {courses.length} {courses.length === 1 ? "course" : "courses"}
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-[-0.03em]">
            All courses
          </h2>
        </div>

        {courses.length === 0 ? (
          <div className="border border-[#d9d9d4] bg-[#f7f7f2] p-14 text-center">
            <BookOpen className="w-8 h-8 text-[#595954] mx-auto mb-3" aria-hidden />
            <h3 className="text-lg font-bold mb-1">Courses are on the way</h3>
            <p className="text-sm text-[#595954]">
              New courses will appear here as soon as they are published.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {courses.map((course) => {
              const poster = videoPosterUrl(course.coverVideoUrl);
              const pct = progressOf(course);
              const length = formatCourseLength(course.estimatedHours);
              return (
                <Link
                  key={course.id}
                  href={`/courses/${course.id}`}
                  className="group flex flex-col border border-[#d9d9d4] hover:border-[#0e0e0e] bg-[#ffffff] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e0e0e]"
                >
                  <div className="relative aspect-video bg-[#0e0e0e] overflow-hidden">
                    {poster ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={poster}
                        alt=""
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                      />
                    ) : (
                      <span className="absolute inset-0 flex items-center justify-center">
                        <PlayCircle className="w-10 h-10 text-[#595954]" aria-hidden />
                      </span>
                    )}
                    <span className="absolute left-3 top-3 font-mono text-[10px] uppercase tracking-widest bg-[#ffffff] text-[#0e0e0e] border border-[#0e0e0e] px-2 py-0.5">
                      {course.level}
                    </span>
                  </div>
                  <div className="flex-1 flex flex-col p-5">
                    <h3 className="text-lg font-extrabold tracking-[-0.02em] leading-snug mb-2 line-clamp-2">
                      {course.title}
                    </h3>
                    <p className="text-sm text-[#595954] line-clamp-2 leading-relaxed mb-5">
                      {course.description}
                    </p>
                    <div className="mt-auto space-y-3">
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] uppercase tracking-wider text-[#595954]">
                        <span className="inline-flex items-center gap-1">
                          <Layers className="w-3.5 h-3.5" aria-hidden />
                          {course.moduleCount} classes · {course.lessonCount} lessons
                        </span>
                        {length && (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" aria-hidden />
                            {length}
                          </span>
                        )}
                      </div>
                      <div>
                        <div
                          className="w-full h-1.5 bg-[#e6e6e0] overflow-hidden"
                          role="progressbar"
                          aria-valuenow={pct}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-label={`${course.title} progress`}
                        >
                          <div className="h-full bg-[#0e0e0e]" style={{ width: `${pct}%` }} />
                        </div>
                        <div className="flex items-center justify-between mt-2 text-xs font-semibold">
                          <span className="font-mono text-[11px] text-[#595954]">
                            {pct > 0 ? `${pct}% complete` : "Not started"}
                          </span>
                          <span className="inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                            {pct > 0 ? "Continue" : "Start course"}
                            <ArrowRight className="w-3.5 h-3.5" aria-hidden />
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
            {courses.length < 3 && (
              <div className="border border-dashed border-[#c7c7bf] bg-[#f7f7f2] p-6 flex flex-col justify-center min-h-[220px]">
                <div className="font-mono text-[11px] uppercase tracking-widest text-[#595954] mb-2">
                  Coming soon
                </div>
                <p className="font-bold leading-snug">
                  More courses are in production and will appear here when
                  they&apos;re ready.
                </p>
              </div>
            )}
          </div>
        )}
      </section>

      <footer className="bg-[#0e0e0e] text-[#f5f5f0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="text-2xl font-extrabold tracking-[-0.04em] uppercase">
              Okike <span className="text-[#e3ee32]">Academy</span>
            </div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-[#a6a69e] mt-1">
              Clear lessons · Structured classes · Learn at your pace
            </p>
          </div>
          <nav className="flex items-center gap-5 text-xs font-mono uppercase tracking-wider" aria-label="Footer">
            <Link href="/" className="hover:text-[#e3ee32] transition-colors py-2">
              Courses
            </Link>
            {user?.isStaff && (
              <Link href="/studio" className="hover:text-[#e3ee32] transition-colors py-2">
                Studio
              </Link>
            )}
          </nav>
        </div>
      </footer>
    </main>
  );
}
