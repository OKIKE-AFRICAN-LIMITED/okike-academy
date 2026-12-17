import Link from "next/link";
import { requireUserPage } from "@/lib/auth";
import { getMyLearning, listAnnouncements, listCourses, touchLearner } from "@/lib/db";
import { AnnouncementBar } from "@/components/AnnouncementBar";
import { videoPosterUrl } from "@/lib/media";
import { DashboardShell, DashHeader } from "@/components/dashboard/DashboardShell";
import { CourseCard, EmptyState, ProgressBar, SectionTitle, StatCard, btn, greeting, timeAgo } from "@/components/ui";
import { BookOpen, CheckCircle2, Clock, Flame, Play } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "My learning · Okike Academy" };

export default async function StudentDashboard() {
  const user = await requireUserPage("/dashboard");
  await touchLearner(user);
  const [mine, catalog, notices] = await Promise.all([
    getMyLearning(user.id),
    listCourses({ userId: user.id }),
    listAnnouncements(true),
  ]);

  const inProgress = mine.filter((c) => c.completedLessons < c.lessonCount);
  const finished = mine.filter((c) => c.lessonCount > 0 && c.completedLessons >= c.lessonCount);
  const lessonsDone = mine.reduce((n, c) => n + c.completedLessons, 0);
  // Lessons are ~30-second parts, so this is minutes of video completed.
  const minutes = Math.round((lessonsDone * 30) / 60);
  const resume = inProgress[0];
  const startedIds = new Set(mine.map((c) => c.courseId));
  const suggestions = catalog.filter((c) => !startedIds.has(c.id));

  return (
    <DashboardShell user={user} active="learning">
      {notices.length > 0 && <AnnouncementBar items={notices} />}
      <DashHeader
        title={`${greeting()}, ${user.name.split(" ")[0]}`}
        subtitle={resume ? "Ready to pick up where you left off?" : "Let's find something to learn today."}
      />

      {resume ? (
        <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
          <Link
            href={resume.nextLesson ? `/courses/${resume.courseId}?lesson=${resume.nextLesson.id}` : `/courses/${resume.courseId}`}
            className="group relative overflow-hidden rounded-xl bg-[#0e0e0e] text-white p-3 flex flex-col sm:flex-row gap-5"
          >
            <div className="relative sm:w-[46%] aspect-video rounded-lg overflow-hidden bg-[#1c1c1a] shrink-0">
              {videoPosterUrl(resume.coverVideoUrl) && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={videoPosterUrl(resume.coverVideoUrl)!} alt="" className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-700" />
              )}
              <span className="absolute inset-0 flex items-center justify-center">
                <span className="w-14 h-14 rounded-full bg-[#e3ee32] text-[#0e0e0e] flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Play className="w-5 h-5 ml-0.5" aria-hidden />
                </span>
              </span>
            </div>
            <div className="flex-1 flex flex-col justify-between py-2 pr-3 gap-4">
              <div>
                <span className="text-xs font-semibold text-[#e3ee32]">Continue learning</span>
                <div className="mt-1 text-2xl font-bold tracking-[-0.03em]">{resume.title}</div>
                {resume.nextLesson && (
                  <div className="mt-2 text-sm text-[#a6a69e]">
                    Up next: <span className="text-white font-semibold">{resume.nextLesson.title}</span>
                    <div className="text-xs mt-0.5">{resume.nextLesson.moduleTitle}</div>
                  </div>
                )}
              </div>
              <div>
                <ProgressBar dark value={(resume.completedLessons / Math.max(1, resume.lessonCount)) * 100} label={`${resume.title} progress`} />
                <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs font-semibold text-[#a6a69e]">
                  <span>{resume.completedLessons} of {resume.lessonCount} lessons</span>
                  <span>Last watched {timeAgo(resume.lastActivityAt)}</span>
                </div>
              </div>
            </div>
          </Link>
          <div className="grid grid-cols-2 gap-4">
            <StatCard accent label="Lessons done" value={lessonsDone} icon={<CheckCircle2 className="w-4 h-4" aria-hidden />} />
            <StatCard label="Minutes watched" value={minutes} icon={<Clock className="w-4 h-4" aria-hidden />} />
            <StatCard label="In progress" value={inProgress.length} icon={<Flame className="w-4 h-4" aria-hidden />} />
            <StatCard label="Completed" value={finished.length} hint={finished.length ? "courses finished" : "keep going!"} icon={<BookOpen className="w-4 h-4" aria-hidden />} />
          </div>
        </div>
      ) : (
        <EmptyState
          icon={<Play className="w-5 h-5" aria-hidden />}
          title={finished.length ? "You've finished everything you started" : "You haven't started a course yet"}
          body="Pick a course below. Every lesson you finish is saved here so you can come back any time."
          action={<Link href="/#courses" className={btn.dark}>Explore courses</Link>}
        />
      )}

      {mine.length > 0 && (
        <section>
          <SectionTitle title="My courses" />
          <div className="rounded-xl bg-white border border-[#e7e7e1] divide-y divide-[#f0f0ea]">
            {mine.map((c) => {
              const pct = Math.round((c.completedLessons / Math.max(1, c.lessonCount)) * 100);
              const done = pct >= 100;
              return (
                <div key={c.courseId} className="flex flex-wrap sm:flex-nowrap items-center gap-4 p-4">
                  <div className="w-24 aspect-video rounded-md overflow-hidden bg-[#0e0e0e] shrink-0">
                    {videoPosterUrl(c.coverVideoUrl, { width: 240, height: 150 }) && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={videoPosterUrl(c.coverVideoUrl, { width: 240, height: 150 })!} alt="" className="w-full h-full object-cover" />
                    )}
                  </div>
                  <div className="flex-1 min-w-[180px]">
                    <div className="font-semibold">{c.title}</div>
                    <div className="mt-2 flex items-center gap-3">
                      <ProgressBar value={pct} label={`${c.title} progress`} className="max-w-xs" />
                      <span className="text-xs font-bold whitespace-nowrap">{pct}%</span>
                    </div>
                  </div>
                  <Link
                    href={c.nextLesson ? `/courses/${c.courseId}?lesson=${c.nextLesson.id}` : `/courses/${c.courseId}`}
                    className={done ? btn.soft : btn.lime}
                  >
                    {done ? "Review" : "Resume"}
                  </Link>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {suggestions.length > 0 && (
        <section>
          <SectionTitle title={mine.length ? "Start something new" : "Recommended for you"} />
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {suggestions.slice(0, 6).map((c) => (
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
              />
            ))}
          </div>
        </section>
      )}
    </DashboardShell>
  );
}
