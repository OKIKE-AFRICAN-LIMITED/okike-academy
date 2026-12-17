import Link from "next/link";
import { getCourseById, getMyLearning, listAnnouncements, listCourses } from "@/lib/db";
import { AnnouncementBar } from "@/components/AnnouncementBar";
import { getCurrentUser } from "@/lib/auth";
import { formatCourseLength, videoPosterUrl } from "@/lib/media";
import { CourseCard, EmptyState, Overline, ProgressBar, btn } from "@/components/ui";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  Layers,
  ListOrdered,
  Play,
  Search,
  Smartphone,
} from "lucide-react";

export const dynamic = "force-dynamic";

const wrap = "max-w-[1200px] mx-auto px-4 sm:px-5 lg:px-8";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const query = await searchParams;
  const q = typeof query.q === "string" ? query.q.trim() : "";
  const user = await getCurrentUser();
  const [allCourses, myLearning, notices] = await Promise.all([
    listCourses({ userId: user?.id }),
    user ? getMyLearning(user.id) : Promise.resolve([]),
    listAnnouncements(true),
  ]);

  const needle = q.toLowerCase();
  const courses = needle
    ? allCourses.filter((c) =>
        `${c.title} ${c.topic} ${c.description}`.toLowerCase().includes(needle)
      )
    : allCourses;

  const featuredSummary = [...allCourses].sort((a, b) => b.readyVideos - a.readyVideos)[0];
  const featured = featuredSummary ? await getCourseById(featuredSummary.id, user?.id) : null;
  const poster = videoPosterUrl(featuredSummary?.coverVideoUrl, { width: 1280, height: 720 });
  const totalLessons = allCourses.reduce((n, c) => n + c.lessonCount, 0);
  const totalMinutes = Math.round(allCourses.reduce((n, c) => n + c.estimatedHours * 60, 0));
  const inProgress = myLearning.filter((c) => c.completedLessons < c.lessonCount);
  const firstName = user?.name.split(" ")[0];

  return (
    <main className="flex-1 bg-white text-[#0e0e0e]">
      {/* Hero */}
      <section className="border-b border-[#e7e7e1] bg-[#fafaf7]">
        {notices.length > 0 && (
          <div className={`${wrap} pt-6 -mb-6 lg:-mb-10`}>
            <AnnouncementBar items={notices} />
          </div>
        )}
        <div className={`${wrap} py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] gap-12 items-center`}>
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-[#e7e7e1] bg-white pl-1.5 pr-3 py-1 text-xs font-medium text-[#595954]">
              <span className="rounded-full bg-[#e3ee32] text-[#0e0e0e] px-2 py-0.5 font-semibold">New</span>
              {firstName ? `Welcome back, ${firstName}` : "Cybersecurity Fundamentals is live"}
            </span>
            <h1 className="mt-6 text-[40px] sm:text-[52px] font-bold tracking-[-0.035em] leading-[1.05]">
              Practical skills, taught one clear lesson at a time.
            </h1>
            <p className="mt-5 text-lg text-[#595954] max-w-lg leading-relaxed">
              Short video courses from OKIKE, organised into classes so you always
              know what to watch next, and pick up right where you left off.
            </p>

            <form action="/" method="get" role="search" className="mt-8 max-w-md">
              <label className="flex items-center gap-2 rounded-xl border border-[#d9d9d3] bg-white p-1.5 pl-4 focus-within:border-[#0e0e0e] transition-colors">
                <Search className="w-4 h-4 text-[#7a7a73] shrink-0" aria-hidden />
                <span className="sr-only">Search courses</span>
                <input
                  name="q"
                  defaultValue={q}
                  placeholder="What do you want to learn?"
                  className="flex-1 min-w-0 h-9 bg-transparent text-sm placeholder:text-[#8a8a83] focus:outline-none"
                />
                <button type="submit" className={`${btn.dark} h-9 px-4`}>
                  Search
                </button>
              </label>
            </form>

            <dl className="mt-10 grid grid-cols-3 max-w-md divide-x divide-[#e7e7e1]">
              {[
                [allCourses.length, allCourses.length === 1 ? "Course" : "Courses"],
                [totalLessons, "Video lessons"],
                [`${totalMinutes}+`, "Minutes"],
              ].map(([v, l], i) => (
                <div key={String(l)} className={i === 0 ? "pr-4" : "px-4"}>
                  <dt className="text-xs text-[#7a7a73]">{l}</dt>
                  <dd className="mt-1 text-2xl font-bold tracking-[-0.03em]">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          {featured && featuredSummary && (
            <Link
              href={`/courses/${featured.id}`}
              className="group block rounded-2xl border border-[#e7e7e1] bg-white p-2 shadow-[0_24px_60px_rgba(14,14,14,0.08)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0e0e0e]"
              aria-label={`Open ${featured.title}`}
            >
              <div className="relative aspect-video rounded-xl overflow-hidden bg-[#0e0e0e]">
                {poster && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={poster} alt="" className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-700" />
                )}
                <span className="absolute inset-0 flex items-center justify-center">
                  <span className="w-16 h-16 rounded-full bg-white/95 flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform">
                    <Play className="w-6 h-6 ml-1 fill-[#0e0e0e]" aria-hidden />
                  </span>
                </span>
              </div>
              <div className="px-3 pt-4 pb-3 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-xs font-medium text-[#7a7a73]">Featured course</div>
                  <div className="mt-0.5 text-lg font-bold tracking-[-0.02em] truncate">{featured.title}</div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#595954]">
                    <span className="inline-flex items-center gap-1"><Layers className="w-3.5 h-3.5" aria-hidden /> {featured.modules.length} classes</span>
                    <span className="inline-flex items-center gap-1"><BookOpen className="w-3.5 h-3.5" aria-hidden /> {featuredSummary.lessonCount} lessons</span>
                    {formatCourseLength(featured.estimatedHours) && (
                      <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" aria-hidden /> {formatCourseLength(featured.estimatedHours)}</span>
                    )}
                  </div>
                </div>
                <span className={`${btn.lime} shrink-0`}>
                  Start <ArrowRight className="w-4 h-4" aria-hidden />
                </span>
              </div>
            </Link>
          )}
        </div>
      </section>

      {/* Continue learning */}
      {inProgress.length > 0 && !q && (
        <section className={`${wrap} pt-14`}>
          <div className="flex items-end justify-between gap-4 mb-5">
            <h2 className="text-2xl font-bold tracking-[-0.03em]">Continue learning</h2>
            <Link href="/dashboard" className="text-sm font-semibold inline-flex items-center gap-1 hover:underline underline-offset-4">
              View all <ChevronRight className="w-4 h-4" aria-hidden />
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {inProgress.slice(0, 3).map((c) => {
              const pct = Math.round((c.completedLessons / Math.max(1, c.lessonCount)) * 100);
              const thumb = videoPosterUrl(c.coverVideoUrl, { width: 320, height: 180 });
              return (
                <Link
                  key={c.courseId}
                  href={c.nextLesson ? `/courses/${c.courseId}?lesson=${c.nextLesson.id}` : `/courses/${c.courseId}`}
                  className="group flex gap-4 rounded-xl border border-[#e7e7e1] bg-white p-3 hover:border-[#cfcfc8] transition-colors"
                >
                  <div className="relative w-32 aspect-video rounded-lg overflow-hidden bg-[#0e0e0e] shrink-0">
                    {thumb && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={thumb} alt="" className="w-full h-full object-cover" />
                    )}
                    <span className="absolute inset-0 flex items-center justify-center bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Play className="w-5 h-5 text-white fill-white" aria-hidden />
                    </span>
                  </div>
                  <div className="min-w-0 flex-1 py-0.5">
                    <div className="text-sm font-bold truncate">{c.title}</div>
                    {c.nextLesson && (
                      <div className="text-xs text-[#595954] truncate mt-0.5">Next: {c.nextLesson.title}</div>
                    )}
                    <ProgressBar value={pct} label={`${c.title} progress`} className="mt-3" />
                    <div className="mt-1.5 text-xs text-[#7a7a73]">{pct}% complete</div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Catalog */}
      <section id="courses" className={`${wrap} py-14 scroll-mt-20`}>
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold tracking-[-0.03em]">
              {q ? `Results for “${q}”` : "Explore courses"}
            </h2>
            <p className="mt-1 text-sm text-[#595954]">
              {q
                ? `${courses.length} ${courses.length === 1 ? "course" : "courses"} found`
                : "Structured video courses you can finish at your own pace."}
            </p>
          </div>
          {q && (
            <Link href="/" className={btn.soft}>
              Clear search
            </Link>
          )}
        </div>

        {courses.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="w-5 h-5" aria-hidden />}
            title={q ? "No courses match that search" : "Courses are on the way"}
            body={q ? "Try a different word, or browse everything." : "New courses appear here as soon as they're published."}
            action={q ? <Link href="/" className={btn.dark}>Browse all courses</Link> : undefined}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {courses.map((c) => (
              <CourseCard
                key={c.id}
                href={`/courses/${c.id}`}
                title={c.title}
                description={c.description}
                level={c.level}
                coverVideoUrl={c.coverVideoUrl}
                classes={c.moduleCount}
                lessons={c.lessonCount}
                hours={c.estimatedHours}
                progress={c.lessonCount ? Math.round((c.completedLessons / c.lessonCount) * 100) : 0}
              />
            ))}
            {!q && courses.length < 3 && (
              <div className="rounded-xl border border-dashed border-[#d9d9d3] bg-[#fafaf7] p-6 flex flex-col items-center justify-center text-center min-h-[280px]">
                <span className="w-11 h-11 rounded-lg bg-white border border-[#e7e7e1] flex items-center justify-center">
                  <Layers className="w-5 h-5 text-[#595954]" aria-hidden />
                </span>
                <div className="mt-4 font-bold">More courses coming soon</div>
                <p className="mt-1 text-sm text-[#595954] max-w-[220px]">New classes are added as soon as they&apos;re finished.</p>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Curriculum preview */}
      {featured && featured.modules.length > 0 && !q && (
        <section className="border-t border-[#e7e7e1] bg-[#fafaf7]">
          <div className={`${wrap} py-16 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] gap-10 lg:gap-14`}>
            <div className="lg:sticky lg:top-24 lg:self-start">
              <Overline>Course syllabus</Overline>
              <h2 className="mt-3 text-3xl font-bold tracking-[-0.03em] leading-tight">{featured.title}</h2>
              <p className="mt-3 text-[#595954] leading-relaxed">
                {featured.modules.length} classes of short video lessons. Each class
                builds on the one before, so you can follow along from day one.
              </p>
              <Link href={`/courses/${featured.id}`} className={`${btn.lime} mt-6`}>
                Start the course <ArrowRight className="w-4 h-4" aria-hidden />
              </Link>
            </div>
            <ol className="rounded-xl border border-[#e7e7e1] bg-white divide-y divide-[#f0f0ea] overflow-hidden">
              {featured.modules.map((mod, idx) => {
                const done = mod.lessons.filter((l) => l.completed).length;
                const complete = done === mod.lessons.length && mod.lessons.length > 0;
                return (
                  <li key={mod.id}>
                    <Link
                      href={`/courses/${featured.id}?class=${idx + 1}`}
                      className="group flex items-center gap-4 px-5 py-4 hover:bg-[#fafaf7] transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#0e0e0e]"
                    >
                      <span
                        className={`w-9 h-9 rounded-lg flex items-center justify-center text-sm font-bold shrink-0 ${
                          complete ? "bg-[#e3ee32]" : "bg-[#f4f4ef] text-[#595954]"
                        }`}
                      >
                        {complete ? <CheckCircle2 className="w-4 h-4" aria-hidden /> : idx + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold truncate">{mod.title.replace(/^Class \d+:\s*/i, "")}</div>
                        <div className="text-xs text-[#7a7a73] mt-0.5">
                          {mod.lessons.length} lessons{done > 0 && !complete ? ` · ${done} done` : ""}
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[#a6a69e] group-hover:text-[#0e0e0e] group-hover:translate-x-0.5 transition-all" aria-hidden />
                    </Link>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>
      )}

      {/* Why Okike Academy */}
      {!q && (
        <section className={`${wrap} py-16`}>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {[
              { icon: ListOrdered, t: "Clear structure", b: "Every course is split into numbered classes and short lessons, so you always know what's next." },
              { icon: Play, t: "Lessons that flow", b: "Each lesson plays into the next. Watch a whole class in one go, or a few minutes at a time." },
              { icon: Smartphone, t: "Learn anywhere", b: "Your progress is saved to your Okike account and follows you to every device." },
            ].map(({ icon: Icon, t, b }) => (
              <div key={t} className="rounded-xl border border-[#e7e7e1] p-6">
                <span className="w-10 h-10 rounded-lg bg-[#0e0e0e] text-[#e3ee32] flex items-center justify-center">
                  <Icon className="w-5 h-5" aria-hidden />
                </span>
                <div className="mt-5 font-bold">{t}</div>
                <p className="mt-1.5 text-sm text-[#595954] leading-relaxed">{b}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* CTA + footer */}
      <section className={`${wrap} pb-16`}>
        <div className="rounded-2xl bg-[#0e0e0e] text-white px-6 py-8 sm:px-12 sm:py-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.03em]">
              {user ? "Ready for your next lesson?" : "Start learning with Okike today."}
            </h2>
            <p className="mt-2 text-[#a6a69e]">
              {user ? "Your progress is waiting for you." : "Use the same account you have on okikeenterprises.com."}
            </p>
          </div>
          <Link href={user ? "/dashboard" : "/signup"} className={`${btn.lime} shrink-0`}>
            {user ? "Go to my learning" : "Join for free"} <ArrowRight className="w-4 h-4" aria-hidden />
          </Link>
        </div>
      </section>

      <footer className="border-t border-[#e7e7e1]">
        <div className={`${wrap} py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-[#7a7a73]`}>
          <span>© {new Date().getFullYear()} OKIKE Enterprises</span>
          <nav className="flex flex-wrap gap-6" aria-label="Footer">
            <Link href="/" className="hover:text-[#0e0e0e]">Courses</Link>
            <a href="https://okikeenterprises.com" className="hover:text-[#0e0e0e]">OKIKE</a>
            <a href="https://studio.okikeenterprises.com" className="hover:text-[#0e0e0e]">OKIKE Studio</a>
          </nav>
        </div>
      </footer>
    </main>
  );
}
