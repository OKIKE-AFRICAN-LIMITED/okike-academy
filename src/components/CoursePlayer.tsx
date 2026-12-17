"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Course, Lesson, SmeReview, VideoStatus } from "@/lib/types";
import { InstitutionalCompliancePanel } from "@/components/InstitutionalCompliancePanel";
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Code2,
  Copy,
  Download,
  Film,
  HelpCircle,
  Link as LinkIcon,
  Loader2,
  Menu,
  Play,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Upload,
  Video,
  X,
  FlaskConical,
} from "lucide-react";
import { labsForCourse, type LabInfo, type LabProgress } from "@/lib/labs/catalog";
import { TutorChat } from "@/components/tutor/TutorChat";

interface CoursePlayerProps {
  /** This learner's hands-on lab results, keyed by lab id. */
  labProgress?: Record<string, LabProgress>;
  initialCourse: Course;
  /** Shows builder tools: video generation, scripts, QA review. */
  studioMode?: boolean;
  /** Lesson to open first (e.g. the start of a class picked on the home page). */
  startLessonId?: string;
  /** Shows the AI tutor (only when a free AI key is set on the server). */
  tutorEnabled?: boolean;
}

function getYouTubeEmbedUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes("youtu.be")) {
      const id = parsed.pathname.slice(1);
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (parsed.hostname.includes("youtube.com")) {
      const v = parsed.searchParams.get("v");
      if (v) return `https://www.youtube.com/embed/${v}`;
      if (parsed.pathname.startsWith("/embed/")) return url;
    }
  } catch {
    return null;
  }
  return null;
}

function StatusPill({ status }: { status: VideoStatus }) {
  const map: Record<VideoStatus, { cls: string; label: string }> = {
    ready: {
      cls: "bg-[#e3ee32] text-[#0e0e0e] border-[#0e0e0e]",
      label: "Video Ready",
    },
    processing: {
      cls: "bg-[#f4f4ef] text-[#0e0e0e] border-[#e7e7e1]",
      label: "Rendering Video...",
    },
    queued: {
      cls: "bg-[#f7f7f2] text-[#0e0e0e] border-[#80807a]",
      label: "In Video Queue",
    },
    failed: {
      cls: "bg-[#fff5f5] text-[#b31f1f] border-[#b31f1f]",
      label: "Retry Video",
    },
    pending: {
      cls: "bg-[#f7f7f2] text-[#595954] border-[#e7e7e1]",
      label: "No Video Yet",
    },
  };
  const item = map[status];
  return (
    <span
      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-md border ${item.cls}`}
    >
      {item.label}
    </span>
  );
}

export function CoursePlayer({
  initialCourse,
  studioMode = false,
  startLessonId,
  labProgress = {},
  tutorEnabled = false,
}: CoursePlayerProps) {
  const [course, setCourse] = useState<Course>(initialCourse);
  // Hands-on labs, one per class (module), for courses that have them.
  const courseLabs = useMemo(() => labsForCourse(course.id), [course.id]);
  const labForModule = (moduleId: string, index: number): LabInfo | undefined =>
    courseLabs.find((l) => moduleId.endsWith(`-class-${String(l.classNumber).padStart(2, "0")}`)) ??
    courseLabs.find((l) => l.classNumber === index + 1);
  const labHref = (lab: LabInfo) => `/courses/${course.slug || course.id}/labs/${lab.id}`;
  const allLessons = useMemo(
    () =>
      course.modules.flatMap((mod) =>
        mod.lessons.map((lesson) => ({ ...lesson, moduleTitle: mod.title }))
      ),
    [course]
  );

  // Open the requested lesson, otherwise resume at the first unfinished one.
  const [activeLessonId, setActiveLessonId] = useState<string>(
    () =>
      (startLessonId && allLessons.some((l) => l.id === startLessonId)
        ? startLessonId
        : allLessons.find((l) => !l.completed)?.id) ||
      allLessons[0]?.id ||
      ""
  );
  // When a part finishes, start the next one automatically.
  const [autoplayNext, setAutoplayNext] = useState(true);
  // True only when the current lesson was opened by auto-play, so it starts playing.
  const [autoStart, setAutoStart] = useState(false);
  const [activeTab, setActiveTab] = useState<"lesson" | "quiz" | "tools" | "qa">(
    "lesson"
  );
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const sidebarRef = useRef<HTMLElement>(null);

  // Phones and tablets: the lesson list opens as a panel. Escape closes it, and the page behind stays still.
  useEffect(() => {
    if (!sidebarOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSidebarOpen(false);
    };
    const small = window.matchMedia("(max-width: 1023px)").matches;
    window.addEventListener("keydown", onKey);
    if (small) document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [sidebarOpen]);

  const [copiedCode, setCopiedCode] = useState(false);
  const [editableCode, setEditableCode] = useState<Record<string, string>>({});
  const [showLivePreview, setShowLivePreview] = useState(true);
  const [quizSelections, setQuizSelections] = useState<
    Record<string, Record<number, number>>
  >({});

  const [videoUrlInput, setVideoUrlInput] = useState("");
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [videoFeedback, setVideoFeedback] = useState<string | null>(null);
  const [queueing, setQueueing] = useState(false);
  const [queueingAll, setQueueingAll] = useState(false);
  const [generatingModuleId, setGeneratingModuleId] = useState<string | null>(
    null
  );
  const [moduleGenError, setModuleGenError] = useState<string | null>(null);

  const activeIndex = allLessons.findIndex((l) => l.id === activeLessonId);
  const activeLesson = allLessons[activeIndex] || allLessons[0];
  const prevLesson = activeIndex > 0 ? allLessons[activeIndex - 1] : null;
  const nextLesson =
    activeIndex >= 0 && activeIndex < allLessons.length - 1
      ? allLessons[activeIndex + 1]
      : null;

  const completedCount = allLessons.filter((l) => l.completed).length;
  const readyVideosCount = allLessons.filter(
    (l) => l.videoStatus === "ready"
  ).length;
  const pendingVideosCount = allLessons.filter(
    (l) => l.videoStatus === "pending" || l.videoStatus === "failed"
  ).length;
  const hasActiveRender = allLessons.some(
    (l) => l.videoStatus === "queued" || l.videoStatus === "processing"
  );

  const progressPct =
    allLessons.length > 0
      ? Math.round((completedCount / allLessons.length) * 100)
      : 0;

  useEffect(() => {
    if (!hasActiveRender) return;
    const timer = setInterval(async () => {
      try {
        const res = await fetch(`/api/courses/${course.id}`, {
          cache: "no-store",
        });
        if (res.ok) {
          const data = await res.json();
          if (data.course) setCourse(data.course);
        }
      } catch {
        // ignore transient poll failures
      }
    }, 8000);
    return () => clearInterval(timer);
  }, [hasActiveRender, course.id]);

  // Keep the current lesson visible in the roadmap (e.g. after auto-play or ?class=N).
  useEffect(() => {
    const aside = sidebarRef.current;
    const el = aside?.querySelector<HTMLElement>(
      `[data-lesson-id="${activeLessonId}"]`
    );
    if (!aside || !el) return;
    // Scroll only the roadmap, never the page itself.
    const elTop =
      el.getBoundingClientRect().top - aside.getBoundingClientRect().top + aside.scrollTop;
    const outOfView =
      elTop < aside.scrollTop ||
      elTop + el.offsetHeight > aside.scrollTop + aside.clientHeight;
    if (outOfView) {
      aside.scrollTo({ top: Math.max(0, elTop - aside.clientHeight / 3) });
    }
  }, [activeLessonId]);

  function patchLessonInState(updated: Lesson) {
    setCourse((prev) => ({
      ...prev,
      modules: prev.modules.map((mod) => ({
        ...mod,
        lessons: mod.lessons.map((l) => (l.id === updated.id ? updated : l)),
      })),
    }));
  }

  async function toggleCompleted(lesson: Lesson) {
    const nextVal = !lesson.completed;
    patchLessonInState({ ...lesson, completed: nextVal });
    await fetch(`/api/lessons/${lesson.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ completed: nextVal }),
    });
  }

  async function markCompleted(lesson: Lesson) {
    if (lesson.completed) return;
    patchLessonInState({ ...lesson, completed: true });
    await fetch(`/api/lessons/${lesson.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ completed: true }),
    }).catch(() => {});
  }

  function handleVideoEnded() {
    if (!activeLesson) return;
    void markCompleted(activeLesson);
    if (autoplayNext && nextLesson?.videoUrl) {
      setAutoStart(true);
      setActiveLessonId(nextLesson.id);
      setActiveTab("lesson");
    }
  }

  async function handleQueueVideo(lesson: Lesson) {
    setQueueing(true);
    setVideoFeedback(null);
    try {
      const res = await fetch(`/api/lessons/${lesson.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ videoStatus: "queued", videoError: null }),
      });
      const data = await res.json();
      if (res.ok && data.lesson) {
        patchLessonInState(data.lesson);
      }
    } finally {
      setQueueing(false);
    }
  }

  async function handleGenerateModule(
    moduleId: string,
    autoQueueVideos = true
  ) {
    setGeneratingModuleId(moduleId);
    setModuleGenError(null);
    try {
      const res = await fetch(`/api/modules/${moduleId}/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ autoQueueVideos }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to generate module");
      }
      if (data.course) {
        setCourse(data.course);
      }
    } catch (err) {
      setModuleGenError(
        err instanceof Error ? err.message : "Module generation failed"
      );
    } finally {
      setGeneratingModuleId(null);
    }
  }

  async function handleQueueAllCourseVideos() {
    setQueueingAll(true);
    try {
      await fetch(`/api/courses/${course.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "queue-videos",
          videoModel: "manim-kokoro",
        }),
      });
      const res = await fetch(`/api/courses/${course.id}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        if (data.course) setCourse(data.course);
      }
    } finally {
      setQueueingAll(false);
    }
  }

  function handleDownloadStoryboard(lesson: Lesson) {
    const payload = {
      lessonId: lesson.id,
      courseTitle: course.title,
      lessonTitle: lesson.title,
      videoModel: lesson.videoModel || "manim-kokoro",
      videoStoryboard: lesson.videoStoryboard,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `storyboard-${lesson.id.slice(0, 8)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleFileUpload(
    lesson: Lesson,
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);
    const videoFile = formData.get("video");
    if (!(videoFile instanceof File) || videoFile.size === 0) {
      setVideoFeedback("Please choose an .mp4 or .webm file first.");
      return;
    }

    setUploadingVideo(true);
    setVideoFeedback(null);
    try {
      const res = await fetch(`/api/lessons/${lesson.id}/video`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      patchLessonInState(data.lesson);
      setVideoFeedback("Video uploaded and ready to play!");
      form.reset();
    } catch (err) {
      setVideoFeedback(
        err instanceof Error ? err.message : "Failed to upload video"
      );
    } finally {
      setUploadingVideo(false);
    }
  }

  async function handleAttachUrl(lesson: Lesson) {
    if (!videoUrlInput.trim()) return;
    setUploadingVideo(true);
    setVideoFeedback(null);
    try {
      const res = await fetch(`/api/lessons/${lesson.id}/video`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ videoUrl: videoUrlInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to attach URL");
      patchLessonInState(data.lesson);
      setVideoUrlInput("");
      setVideoFeedback("Video link attached!");
    } catch (err) {
      setVideoFeedback(
        err instanceof Error ? err.message : "Failed to attach URL"
      );
    } finally {
      setUploadingVideo(false);
    }
  }

  function selectLesson(id: string) {
    setAutoStart(false);
    setActiveLessonId(id);
    setActiveTab("lesson");
    setSidebarOpen(false);
    setVideoFeedback(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (!activeLesson) {
    return (
      <div className="p-10 text-center text-[#595954]">
        This course has no lessons yet.
      </div>
    );
  }

  const currentCode =
    editableCode[activeLesson.id] ?? activeLesson.codeExample ?? "";
  const isHtmlPreviewable =
    activeLesson.codeLanguage?.toLowerCase() === "html" &&
    Boolean(activeLesson.codeExample);
  const ytEmbed = activeLesson.videoUrl
    ? getYouTubeEmbedUrl(activeLesson.videoUrl)
    : null;
  const activeModule = course.modules.find(
    (m) => m.id === activeLesson.moduleId
  );
  const partNumber =
    (activeModule?.lessons.findIndex((l) => l.id === activeLesson.id) ?? -1) + 1;
  const nextIsNewClass =
    nextLesson !== null && nextLesson.moduleId !== activeLesson.moduleId;
  // Learners only see tabs that have something in them.
  const tabs: { id: "lesson" | "quiz" | "tools" | "qa"; show: boolean }[] = [
    { id: "lesson", show: true },
    { id: "quiz", show: studioMode || activeLesson.quiz.length > 0 },
    { id: "tools", show: studioMode },
    { id: "qa", show: studioMode },
  ];
  const visibleTabs = tabs.filter((t) => t.show);
  const currentTab = visibleTabs.some((t) => t.id === activeTab)
    ? activeTab
    : "lesson";

  return (
    <div className="flex-1 flex flex-col bg-[#ffffff]">
      {/* Architectural Course Sub-Header */}
      <div className="bg-white border-b border-[#e7e7e1] px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            className="lg:hidden shrink-0 inline-flex items-center justify-center gap-1.5 h-10 px-3 border border-[#e7e7e1] bg-[#ffffff] text-[#0e0e0e] text-sm font-semibold rounded-lg"
            aria-label={sidebarOpen ? "Close the lesson list" : "Open the lesson list"}
            aria-expanded={sidebarOpen}
            aria-controls="course-roadmap"
          >
            {sidebarOpen ? (
              <X className="w-4 h-4" aria-hidden />
            ) : (
              <Menu className="w-4 h-4" aria-hidden />
            )}
            <span className="hidden min-[400px]:inline">Lessons</span>
          </button>
          <div className="min-w-0">
            <h1 className="font-bold tracking-[-0.02em] text-[#0e0e0e] truncate text-base sm:text-lg">
              {course.title}
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#595954]">
              <span>{course.level}</span>
              <span>/</span>
              <span>
                {completedCount}/{allLessons.length} lessons done ({progressPct}%)
              </span>
              {studioMode && (
                <>
                  <span>/</span>
                  <span className="text-[#0e0e0e] font-semibold">
                    {readyVideosCount}/{allLessons.length} videos ready
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {!studioMode ? (
          <Link
            href="/"
            className="hidden sm:inline-flex text-sm font-semibold h-9 px-3.5 rounded-lg border border-[#d9d9d3] hover:border-[#0e0e0e] bg-white text-[#0e0e0e] items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden />
            All courses
          </Link>
        ) : (
        <div className="flex flex-wrap items-center gap-2">
          {pendingVideosCount > 0 && (
            <button
              type="button"
              disabled={queueingAll}
              onClick={handleQueueAllCourseVideos}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#e3ee32] hover:bg-[#d8e324] disabled:opacity-60 text-[#0e0e0e] border border-[#e7e7e1] text-xs font-bold transition-colors rounded-lg"
            >
              {queueingAll ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              Generate All Videos ({pendingVideosCount})
            </button>
          )}
          <Link
            href="/video-studio"
            className="text-xs font-semibold px-3.5 py-2 border border-[#e7e7e1] hover:border-[#0e0e0e] bg-[#ffffff] text-[#0e0e0e] inline-flex items-center gap-1.5 rounded-lg"
          >
            <Film className="w-3.5 h-3.5" />
            Video Queue
          </Link>
        </div>
        )}
      </div>

      {/* Main 2-Column Layout */}
      <div className="flex-1 flex relative max-w-[1560px] w-full mx-auto">
        {/* Phones and tablets: tap outside the open lesson list to close it */}
        {sidebarOpen && (
          <button
            type="button"
            aria-label="Close the lesson list"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden fixed inset-x-0 bottom-0 top-[var(--nav-h)] z-30 bg-[#0e0e0e]/30"
          />
        )}
        {/* Left Roadmap Sidebar */}
        <aside
          ref={sidebarRef}
          id="course-roadmap"
          className={`${
            sidebarOpen
              ? "fixed left-0 top-[var(--nav-h)] bottom-0 z-40 block w-[min(20rem,85vw)] shadow-2xl pb-[env(safe-area-inset-bottom)]"
              : "hidden"
          } lg:sticky lg:top-[var(--nav-h)] lg:bottom-auto lg:z-auto lg:self-start lg:h-[calc(100dvh-var(--nav-h))] lg:block lg:w-80 lg:shadow-none lg:pb-0 shrink-0 bg-[#fafaf7] border-r border-[#e7e7e1] overflow-y-auto overscroll-contain`}
        >
          <div className="p-4">
            <div className="lg:hidden flex items-center justify-between mb-3 -mt-1">
              <span className="text-sm font-bold text-[#0e0e0e]">Lessons</span>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close the lesson list"
                className="w-10 h-10 -mr-2 inline-flex items-center justify-center rounded-lg hover:bg-[#f4f4ef]"
              >
                <X className="w-4 h-4" aria-hidden />
              </button>
            </div>
            <div className="flex items-center justify-between mb-2.5 px-1">
              <span className="text-[11px] font-bold text-[#595954]">
                Course Roadmap
              </span>
              <span className="font-mono text-[11px] font-bold text-[#0e0e0e]">
                {progressPct}%
              </span>
            </div>

            <div className="w-full h-2 rounded-full bg-[#e6e6e0] overflow-hidden mb-5">
              <div
                className="h-full rounded-full bg-[#0e0e0e] transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="space-y-6">
              {course.modules.map((mod, mIdx) => {
                const isStubModule = mod.lessons.some(
                  (l) => !l.contentMarkdown.trim()
                );
                const moduleDone = mod.lessons.filter((l) => l.completed).length;
                return (
                <div key={mod.id}>
                  <div className="text-xs font-bold text-[#0e0e0e] mb-2 px-1 flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2">
                      <span className="font-mono text-[11px] text-[#595954] mt-0.5 shrink-0">
                        {String(mIdx + 1).padStart(2, "0")}
                      </span>
                      <span className="leading-snug tracking-[-0.01em] text-[13px]">
                        {mod.title}
                      </span>
                    </div>
                    {isStubModule && studioMode ? (
                      <span className="text-[11px] px-1.5 py-0.5 bg-[#f4f4ef] border border-[#e7e7e1] text-[#0e0e0e] shrink-0 rounded-lg">
                        Outline
                      </span>
                    ) : (
                      <span
                        className={`font-mono text-[11px] shrink-0 mt-0.5 ${
                          moduleDone === mod.lessons.length && mod.lessons.length > 0
                            ? "text-[#0e0e0e] font-bold"
                            : "text-[#595954]"
                        }`}
                        aria-label={`${moduleDone} of ${mod.lessons.length} lessons done`}
                      >
                        {moduleDone}/{mod.lessons.length}
                      </span>
                    )}
                  </div>
                  <ul className="space-y-1">
                    {mod.lessons.map((lesson) => {
                      const isActive = lesson.id === activeLesson.id;
                      return (
                        <li key={lesson.id}>
                          <button
                            type="button"
                            data-lesson-id={lesson.id}
                            aria-current={isActive ? "true" : undefined}
                            onClick={() => selectLesson(lesson.id)}
                            className={`w-full text-left px-3 py-2.5 rounded-lg text-sm flex items-start gap-2.5 transition-colors ${
                              isActive
                                ? "bg-[#0e0e0e] text-[#ffffff] font-semibold"
                                : "bg-transparent text-[#0e0e0e] hover:bg-white"
                            }`}
                          >
                            <span className="mt-0.5 shrink-0">
                              {lesson.completed ? (
                                <CheckCircle2
                                  className={`w-4 h-4 ${
                                    isActive
                                      ? "text-[#e3ee32]"
                                      : "text-[#0e0e0e]"
                                  }`}
                                />
                              ) : (
                                <Circle
                                  className={`w-4 h-4 ${
                                    isActive
                                      ? "text-[#80807a]"
                                      : "text-[#c7c7bf]"
                                  }`}
                                />
                              )}
                            </span>
                            <span className="flex-1 leading-snug text-[13px]">
                              {lesson.title}
                            </span>
                            {lesson.videoStatus === "ready" ? (
                              <Play
                                className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${
                                  isActive
                                    ? "text-[#e3ee32]"
                                    : "text-[#0e0e0e]"
                                }`}
                              />
                            ) : lesson.videoStatus === "processing" ||
                              lesson.videoStatus === "queued" ? (
                              <Loader2
                                className={`w-3.5 h-3.5 mt-0.5 shrink-0 animate-spin ${
                                  isActive
                                    ? "text-[#e3ee32]"
                                    : "text-[#595954]"
                                }`}
                              />
                            ) : null}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                  {(() => {
                    const lab = labForModule(mod.id, mIdx);
                    if (!lab) return null;
                    const passed = labProgress[lab.id]?.passed;
                    return (
                      <Link
                        href={labHref(lab)}
                        className="mt-1 w-full px-3 py-2.5 rounded-lg text-sm flex items-start gap-2.5 text-[#0e0e0e] hover:bg-white"
                      >
                        <span className="mt-0.5 shrink-0">
                          {passed ? (
                            <CheckCircle2 className="w-4 h-4 text-[#0e0e0e]" />
                          ) : (
                            <FlaskConical className="w-4 h-4 text-[#595954]" />
                          )}
                        </span>
                        <span className="flex-1 leading-snug text-[13px]">
                          <span className="font-semibold">Lab:</span> {lab.title}
                        </span>
                      </Link>
                    );
                  })()}
                </div>
              );
              })}
            </div>
          </div>
        </aside>

        {/* Main Lesson Pane */}
        <main className="flex-1 min-w-0 px-4 sm:px-8 lg:px-12 pt-6 sm:pt-8 pb-24 sm:pb-24 bg-[#ffffff]">
          <div className="max-w-4xl mx-auto space-y-7">
            {/* Lesson Header */}
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2.5 mb-2">
                  <span className="text-[11px] font-semibold text-[#595954]">
                    {activeLesson.moduleTitle}
                    {partNumber > 0 && activeModule && (
                      <> · Part {partNumber} of {activeModule.lessons.length}</>
                    )}
                  </span>
                  {studioMode && <StatusPill status={activeLesson.videoStatus} />}
                </div>
                <h2 className="text-2xl sm:text-4xl font-bold tracking-[-0.03em] text-[#0e0e0e] leading-tight">
                  {activeLesson.title}
                </h2>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!prevLesson}
                  onClick={() => prevLesson && selectLesson(prevLesson.id)}
                  className="inline-flex items-center gap-1 h-10 px-3.5 rounded-lg text-sm font-semibold border border-[#d9d9d3] bg-white hover:border-[#0e0e0e] disabled:opacity-35 text-[#0e0e0e]"
                >
                  <ChevronLeft className="w-4 h-4" /> Prev
                </button>
                <button
                  type="button"
                  disabled={!nextLesson}
                  onClick={() => nextLesson && selectLesson(nextLesson.id)}
                  className="inline-flex items-center gap-1 h-10 px-3.5 rounded-lg text-sm font-semibold bg-[#e3ee32] hover:bg-[#d8e324] disabled:bg-[#f7f7f2] disabled:text-[#80807a] text-[#0e0e0e]"
                >
                  Next <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Clean 16:9 Video Frame */}
            <section className="overflow-hidden rounded-xl bg-[#0e0e0e]">
              {activeLesson.videoUrl ? (
                ytEmbed ? (
                  <div className="aspect-video w-full">
                    <iframe
                      src={ytEmbed}
                      className="w-full h-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      title={activeLesson.title}
                    />
                  </div>
                ) : (
                  <video
                    key={activeLesson.videoUrl}
                    src={activeLesson.videoUrl}
                    controls
                    playsInline
                    preload="metadata"
                    autoPlay={autoStart}
                    onEnded={handleVideoEnded}
                    className="w-full aspect-video bg-[#0e0e0e]"
                  >
                    {activeLesson.subtitleUrl && (
                      <track
                        kind="subtitles"
                        src={activeLesson.subtitleUrl}
                        srcLang="en"
                        label="English"
                        default
                      />
                    )}
                  </video>
                )
              ) : !studioMode ? (
                <div className="aspect-video px-6 text-center text-[#f5f5f0] flex flex-col items-center justify-center gap-3">
                  <Video className="w-8 h-8 text-[#e3ee32]" aria-hidden />
                  <h3 className="text-lg font-bold">
                    Video coming soon
                  </h3>
                  <p className="text-xs sm:text-sm text-[#a6a69e] max-w-md">
                    The video for this lesson is still in production. You can
                    read the lesson guide below in the meantime.
                  </p>
                </div>
              ) : activeLesson.videoStatus === "processing" ||
                activeLesson.videoStatus === "queued" ? (
                <div className="px-6 py-14 text-center text-[#f5f5f0] flex flex-col items-center justify-center gap-3">
                  <div className="w-12 h-12 bg-[#1c1c1a] border border-[#e3ee32] flex items-center justify-center rounded-lg">
                    <Loader2 className="w-6 h-6 text-[#e3ee32] animate-spin" />
                  </div>
                  <h3 className="text-lg font-bold">
                    {activeLesson.videoStatus === "processing"
                      ? "Rendering Your Lesson Video..."
                      : "Waiting in Cloud Video Queue..."}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#a6a69e] max-w-md">
                    Your Okike Academy video is rendering automatically (~35s)
                    and will appear here as soon as it’s ready. You can read the
                    lesson below while it finishes.
                  </p>
                </div>
              ) : (
                <div className="px-6 py-12 text-center text-[#f5f5f0] flex flex-col items-center justify-center gap-3">
                  <div className="w-12 h-12 bg-[#1c1c1a] border border-[#595954] flex items-center justify-center rounded-lg">
                    <Video className="w-6 h-6 text-[#e3ee32]" />
                  </div>
                  <h3 className="text-lg font-bold">
                    Generate Video for This Lesson
                  </h3>
                  <p className="text-xs sm:text-sm text-[#a6a69e] max-w-md">
                    Create a narrated motion-graphics video synced directly to
                    this lesson.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                    <button
                      type="button"
                      disabled={queueing}
                      onClick={() => handleQueueVideo(activeLesson)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#e3ee32] hover:bg-[#d8e324] disabled:opacity-60 text-[#0e0e0e] text-sm font-bold transition-colors"
                    >
                      {queueing ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Sparkles className="w-4 h-4" />
                      )}
                      Generate Lesson Video
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("tools")}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#1c1c1a] hover:bg-[#2a2a27] border border-[#595954] text-[#f5f5f0] text-xs font-semibold rounded-lg"
                    >
                      <Upload className="w-3.5 h-3.5" /> Upload Own MP4
                    </button>
                  </div>
                </div>
              )}
            </section>

            {activeLesson.videoUrl && !ytEmbed && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#f4f4ef] px-4 py-2.5">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0e0e0e] cursor-pointer select-none min-h-[32px]">
                  <input
                    type="checkbox"
                    checked={autoplayNext}
                    onChange={(e) => setAutoplayNext(e.target.checked)}
                    className="w-4 h-4 accent-[#0e0e0e]"
                  />
                  Auto-play next part
                </label>
                {nextLesson ? (
                  <button
                    type="button"
                    onClick={() => selectLesson(nextLesson.id)}
                    className="text-xs text-[#595954] hover:text-[#0e0e0e] text-right min-h-[32px]"
                  >
                    Up next{nextIsNewClass ? " · new class" : ""}:{" "}
                    <span className="font-semibold text-[#0e0e0e]">
                      {nextIsNewClass ? `${nextLesson.moduleTitle} · ` : ""}
                      {nextLesson.title}
                    </span>
                  </button>
                ) : (
                  <span className="text-xs font-semibold text-[#0e0e0e]">
                    Last lesson of the course
                  </span>
                )}
              </div>
            )}

            {(() => {
              if (!activeModule || partNumber !== activeModule.lessons.length) return null;
              const lab = labForModule(activeModule.id, course.modules.indexOf(activeModule));
              if (!lab) return null;
              const p = labProgress[lab.id];
              return (
                <Link
                  href={labHref(lab)}
                  className="group flex items-center gap-4 rounded-xl border border-[#0e0e0e] bg-[#0e0e0e] px-5 py-4 text-white"
                >
                  <FlaskConical className="w-6 h-6 shrink-0 text-[#e3ee32]" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-white/60">
                      Hands-on lab{p?.passed ? " · passed" : ""}
                    </span>
                    <span className="block text-base font-semibold">{lab.title}</span>
                    <span className="block text-[13px] text-white/75">{lab.blurb}</span>
                  </span>
                  <span className="hidden sm:inline-flex items-center gap-1 rounded-lg bg-[#e3ee32] px-3.5 h-9 text-sm font-semibold text-[#0e0e0e]">
                    {p?.passed ? "Open" : "Start"} <ArrowUpRight className="w-4 h-4" aria-hidden />
                  </span>
                </Link>
              );
            })()}

            {/* Architectural 3-Tab Panel */}
            <div className="rounded-xl border border-[#e7e7e1] bg-white overflow-hidden">
              {visibleTabs.length > 1 && (
              <div className="flex flex-wrap items-center gap-1 p-2 border-b border-[#f0f0ea] bg-[#fafaf7]">
                <button
                  type="button"
                  onClick={() => setActiveTab("lesson")}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors ${
                    currentTab === "lesson"
                      ? "bg-[#0e0e0e] text-white"
                      : "text-[#595954] hover:text-[#0e0e0e] hover:bg-white"
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" /> Lesson guide
                </button>

                {tabs[1].show && (
                <button
                  type="button"
                  onClick={() => setActiveTab("quiz")}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors ${
                    currentTab === "quiz"
                      ? "bg-[#0e0e0e] text-white"
                      : "text-[#595954] hover:text-[#0e0e0e] hover:bg-white"
                  }`}
                >
                  <HelpCircle className="w-3.5 h-3.5" /> Quiz
                  {activeLesson.quiz.length > 0 && (
                    <span className="px-1.5 py-0.5 rounded-md bg-[#f4f4ef] border border-[#e7e7e1] text-[#0e0e0e] text-[11px]">
                      {activeLesson.quiz.length}
                    </span>
                  )}
                </button>
                )}

                {studioMode && (
                <button
                  type="button"
                  onClick={() => setActiveTab("tools")}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors ${
                    currentTab === "tools"
                      ? "bg-[#0e0e0e] text-white"
                      : "text-[#595954] hover:text-[#0e0e0e] hover:bg-white"
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" /> Video script
                </button>
                )}

                {studioMode && (
                <button
                  type="button"
                  onClick={() => setActiveTab("qa")}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors ${
                    currentTab === "qa"
                      ? "bg-[#0e0e0e] text-white"
                      : "text-[#595954] hover:text-[#0e0e0e] hover:bg-white"
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" /> QA &amp; review
                  {activeLesson.smeReview?.approved && (
                    <span className="px-1.5 py-0.5 rounded-md bg-[#e3ee32] border border-[#e7e7e1] text-[#0e0e0e] text-[11px]">
                      ✓
                    </span>
                  )}
                </button>
                )}
              </div>
              )}

              <div className="p-6 sm:p-8">
                {/* TAB 1: LESSON GUIDE */}
                {currentTab === "lesson" && (
                  <div className="space-y-8">
                    {!activeLesson.contentMarkdown.trim() && !studioMode ? (
                      <p className="text-sm text-[#595954]">
                        The written guide for this lesson is being prepared.
                      </p>
                    ) : !activeLesson.contentMarkdown.trim() ? (
                      <div className="p-8 bg-[#f7f7f2] border border-[#e7e7e1] text-center space-y-4 rounded-lg">
                        <div className="text-xs text-[#595954]">
                          STAGE 2 · MODULE GENERATOR
                        </div>
                        <h3 className="text-xl font-bold text-[#0e0e0e]">
                          Generate Lessons &amp; Video Scripts for This Module
                        </h3>
                        <p className="text-sm text-[#595954] max-w-lg mx-auto">
                          This module is currently a roadmap outline. Click
                          below to generate all full lesson guides, quizzes, and
                          5-scene v5 video scripts for{" "}
                          <strong className="text-[#0e0e0e]">
                            {activeLesson.moduleTitle}
                          </strong>{" "}
                          (and automatically queue their videos for Colab →
                          Cloudinary).
                        </p>
                        {moduleGenError && (
                          <div className="p-3 bg-[#fff5f5] border border-[#b31f1f] text-[#b31f1f] text-xs font-semibold max-w-md mx-auto rounded-lg">
                            {moduleGenError}
                          </div>
                        )}
                        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                          <button
                            type="button"
                            disabled={generatingModuleId === activeLesson.moduleId}
                            onClick={() =>
                              handleGenerateModule(activeLesson.moduleId, true)
                            }
                            className="inline-flex items-center gap-2 px-6 py-3 bg-[#e3ee32] hover:bg-[#d8e324] disabled:opacity-60 border border-[#e7e7e1] text-[#0e0e0e] font-bold text-sm rounded-lg"
                          >
                            {generatingModuleId === activeLesson.moduleId ? (
                              <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                Generating Module Content (~15s)...
                              </>
                            ) : (
                              <>
                                <Sparkles className="w-4 h-4" />
                                Generate Module &amp; Queue Videos
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            disabled={generatingModuleId === activeLesson.moduleId}
                            onClick={() =>
                              handleGenerateModule(activeLesson.moduleId, false)
                            }
                            className="inline-flex items-center gap-2 px-4 py-3 bg-[#ffffff] hover:bg-[#f4f4ef] border border-[#e7e7e1] text-[#0e0e0e] font-semibold text-xs rounded-lg"
                          >
                            Generate Text Only (Queue Videos Later)
                          </button>
                        </div>
                      </div>
                    ) : (
                      <article className="lesson-prose [&_table]:w-full [&_table]:my-3 [&_table]:text-sm [&_table]:border [&_table]:border-[#e7e7e1] [&_table]:border-separate [&_table]:border-spacing-0 [&_table]:rounded-lg [&_table]:overflow-hidden [&_th]:text-left [&_th]:font-semibold [&_th]:bg-[#fafaf7] [&_th]:text-[#595954] [&_th]:px-3.5 [&_th]:py-2.5 [&_th]:border-b [&_th]:border-[#e7e7e1] [&_td]:px-3.5 [&_td]:py-2.5 [&_td]:align-top [&_td]:border-b [&_td]:border-[#f0f0ea] [&_tr:last-child_td]:border-b-0 sm:[&_td:first-child]:whitespace-nowrap sm:[&_td:first-child]:w-px">
                        <ReactMarkdown
                          remarkPlugins={[remarkGfm]}
                          components={{
                            // Wide tables scroll inside their own box instead of pushing the page sideways.
                            table: ({ children }) => (
                              <div className="table-scroll">
                                <table>{children}</table>
                              </div>
                            ),
                          }}
                        >
                          {activeLesson.contentMarkdown}
                        </ReactMarkdown>
                      </article>
                    )}

                    {/* Try It Yourself Code Sandbox */}
                    {activeLesson.codeExample && (
                      <section className="border border-[#e7e7e1] bg-[#f7f7f2] p-4 sm:p-5 rounded-lg">
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                          <h3 className="text-xs font-bold text-[#0e0e0e] flex items-center gap-2">
                            <Code2 className="w-4 h-4" />
                            Try It Yourself ({activeLesson.codeLanguage || "code"})
                          </h3>
                          <div className="flex items-center gap-2">
                            {isHtmlPreviewable && (
                              <button
                                type="button"
                                onClick={() => setShowLivePreview((v) => !v)}
                                className="text-xs font-bold px-3 py-1.5 bg-[#e3ee32] border border-[#e7e7e1] text-[#0e0e0e] rounded-lg"
                              >
                                {showLivePreview ? "Hide Preview" : "Live Preview"}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(currentCode);
                                setCopiedCode(true);
                                setTimeout(() => setCopiedCode(false), 1800);
                              }}
                              className="text-xs font-semibold px-3 py-1.5 bg-[#ffffff] border border-[#e7e7e1] hover:border-[#0e0e0e] text-[#0e0e0e] inline-flex items-center gap-1 rounded-lg"
                            >
                              {copiedCode ? (
                                <>
                                  <Check className="w-3.5 h-3.5" /> Copied
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" /> Copy
                                </>
                              )}
                            </button>
                          </div>
                        </div>

                        <div
                          className={`grid gap-3 ${
                            isHtmlPreviewable && showLivePreview
                              ? "grid-cols-1 lg:grid-cols-2"
                              : "grid-cols-1"
                          }`}
                        >
                          <textarea
                            value={currentCode}
                            onChange={(e) =>
                              setEditableCode((prev) => ({
                                ...prev,
                                [activeLesson.id]: e.target.value,
                              }))
                            }
                            spellCheck={false}
                            rows={10}
                            className="w-full font-mono text-xs sm:text-sm p-4 bg-[#0e0e0e] text-[#f5f5f0] border border-[#e7e7e1] focus:outline-none rounded-lg"
                          />
                          {isHtmlPreviewable && showLivePreview && (
                            <iframe
                              title="Live HTML Preview"
                              sandbox="allow-scripts"
                              srcDoc={currentCode}
                              className="w-full min-h-[240px] bg-[#ffffff] border border-[#e7e7e1] rounded-lg"
                            />
                          )}
                        </div>
                      </section>
                    )}

                    {/* Key Takeaways */}
                    {activeLesson.keyTakeaways.length > 0 && (
                      <section className="bg-[#f4f4ef] border border-[#e7e7e1] p-5 rounded-lg">
                        <div className="text-xs font-bold text-[#0e0e0e] mb-3">
                          Key Takeaways
                        </div>
                        <ul className="space-y-2.5">
                          {activeLesson.keyTakeaways.map((point, idx) => (
                            <li
                              key={idx}
                              className="flex items-start gap-2.5 text-sm text-[#0e0e0e]"
                            >
                              <span className="font-mono text-xs font-bold bg-[#e3ee32] border border-[#e7e7e1] px-1.5 py-0.5 shrink-0 rounded-lg">
                                0{idx + 1}
                              </span>
                              <span>{point}</span>
                            </li>
                          ))}
                        </ul>
                      </section>
                    )}
                  </div>
                )}

                {/* TAB 2: QUICK QUIZ */}
                {currentTab === "quiz" && (
                  <div className="space-y-7">
                    {activeLesson.quiz.length === 0 ? (
                      <p className="text-sm text-[#595954]">
                        No quiz questions for this lesson.
                      </p>
                    ) : (
                      <>
                      {(() => {
                        const picks = quizSelections[activeLesson.id] || {};
                        const answeredCount = Object.keys(picks).length;
                        const score = activeLesson.quiz.filter((q, i) => picks[i] === q.correctIndex).length;
                        const total = activeLesson.quiz.length;
                        const finished = answeredCount === total;
                        return (
                          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#f4f4ef] px-4 py-3">
                            <div className="text-sm">
                              {finished ? (
                                <>
                                  <span className="font-bold">You scored {score} of {total}.</span>{" "}
                                  <span className="text-[#595954]">
                                    {score === total
                                      ? "Excellent, you've got this class covered."
                                      : score >= Math.ceil(total / 2)
                                        ? "Good work. Review the explanations below for the ones you missed."
                                        : "Rewatch the class, then try again."}
                                  </span>
                                </>
                              ) : (
                                <span className="text-[#595954]">
                                  {total} questions on this class. Answered {answeredCount} of {total}.
                                </span>
                              )}
                            </div>
                            {answeredCount > 0 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setQuizSelections((prev) => ({ ...prev, [activeLesson.id]: {} }))
                                }
                                className="h-8 px-3 rounded-lg border border-[#d9d9d3] bg-white hover:border-[#0e0e0e] text-xs font-semibold"
                              >
                                Try again
                              </button>
                            )}
                          </div>
                        );
                      })()}
                      {activeLesson.quiz.map((q, qIdx) => {
                        const selected = quizSelections[activeLesson.id]?.[qIdx];
                        const answered = selected !== undefined;
                        const isCorrect = selected === q.correctIndex;
                        return (
                          <div key={qIdx} className="space-y-3">
                            <p className="font-bold text-base text-[#0e0e0e]">
                              <span className="font-mono text-xs text-[#595954] mr-2">
                                0{qIdx + 1} /
                              </span>
                              {q.question}
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              {q.options.map((opt, oIdx) => {
                                let btnClass =
                                  answered ? "border-[#e7e7e1] bg-white text-[#80807a]" : "border-[#e7e7e1] hover:border-[#0e0e0e] bg-white text-[#0e0e0e]";
                                if (answered) {
                                  if (oIdx === q.correctIndex) {
                                    btnClass =
                                      "border-[#0e0e0e] bg-[#e3ee32] text-[#0e0e0e] font-bold";
                                  } else if (oIdx === selected) {
                                    btnClass =
                                      "border-[#b31f1f] bg-[#fff5f5] text-[#b31f1f]";
                                  }
                                }
                                return (
                                  <button
                                    key={oIdx}
                                    type="button"
                                    disabled={answered}
                                    aria-pressed={selected === oIdx}
                                    onClick={() =>
                                      setQuizSelections((prev) => ({
                                        ...prev,
                                        [activeLesson.id]: {
                                          ...(prev[activeLesson.id] || {}),
                                          [qIdx]: oIdx,
                                        },
                                      }))
                                    }
                                    className={`text-left px-4 py-3 border text-sm transition-colors rounded-lg disabled:cursor-default ${btnClass}`}
                                  >
                                    {opt}
                                  </button>
                                );
                              })}
                            </div>
                            {answered && (
                              <p
                                className={`text-xs p-3.5 border rounded-lg ${
                                  isCorrect
                                    ? "bg-[#f7f7f2] text-[#0e0e0e] border-[#0e0e0e]"
                                    : "bg-[#f4f4ef] text-[#0e0e0e] border-[#e7e7e1]"
                                }`}
                              >
                                <strong>
                                  {isCorrect ? "Correct — " : "Explanation — "}
                                </strong>
                                {q.explanation}
                              </p>
                            )}
                          </div>
                        );
                      })}
                      </>
                    )}
                  </div>
                )}

                {/* TAB 3: VIDEO SCRIPT & UPLOAD */}
                {currentTab === "tools" && (
                  <div className="space-y-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="font-bold text-sm text-[#0e0e0e]">
                          Lesson Video Script ({activeLesson.videoStoryboard.length}{" "}
                          scenes)
                        </h3>
                        <p className="text-xs text-[#595954]">
                          Synced narration &amp; motion-graphics beats for this
                          lesson.
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleDownloadStoryboard(activeLesson)}
                          className="text-xs font-semibold px-3 py-2 border border-[#e7e7e1] hover:border-[#0e0e0e] bg-[#ffffff] text-[#0e0e0e] inline-flex items-center gap-1.5 rounded-lg"
                        >
                          <Download className="w-3.5 h-3.5" /> Export JSON
                        </button>
                        <button
                          type="button"
                          disabled={queueing}
                          onClick={() => handleQueueVideo(activeLesson)}
                          className="text-xs font-bold px-3.5 py-2 bg-[#e3ee32] hover:bg-[#d8e324] border border-[#e7e7e1] text-[#0e0e0e] inline-flex items-center gap-1.5 rounded-lg"
                        >
                          <Sparkles className="w-3.5 h-3.5" /> Re-Generate Video
                        </button>
                      </div>
                    </div>

                    <div className="border-t border-[#e7e7e1]">
                      {activeLesson.videoStoryboard.map((scene) => (
                        <div
                          key={scene.sceneNumber}
                          className="p-4 border-b border-[#e7e7e1] bg-[#f7f7f2] text-xs space-y-1.5"
                        >
                          <div className="flex items-center justify-between font-mono font-bold text-[#0e0e0e]">
                            <span>
                              0{scene.sceneNumber} /{" "}
                              {scene.heading || "Scene"}
                            </span>
                            {scene.template && (
                              <span className="px-2 py-0.5 rounded-md bg-[#f4f4ef] border border-[#e7e7e1] text-[#0e0e0e] text-[11px]">
                                {scene.template.replace("_", " ")}
                              </span>
                            )}
                          </div>
                          <p className="text-[#2b2b28]">
                            &ldquo;{scene.narration}&rdquo;
                          </p>
                          {scene.bullets && scene.bullets.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {scene.bullets.map((b, i) => (
                                <span
                                  key={i}
                                  className="px-2 py-0.5 rounded-md bg-[#ffffff] border border-[#e7e7e1] text-[#595954] text-[11px]"
                                >
                                  {b}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <form
                        onSubmit={(e) => handleFileUpload(activeLesson, e)}
                        className="space-y-3 p-4 bg-[#f7f7f2] border border-[#e7e7e1] rounded-lg"
                      >
                        <div className="text-xs font-bold text-[#0e0e0e]">
                          Upload Custom Video (.mp4)
                        </div>
                        <input
                          type="file"
                          name="video"
                          accept="video/mp4,video/webm"
                          className="block w-full text-xs text-[#595954] file:mr-3 file:py-1.5 file:px-3 file:border file:border-[#0e0e0e] file:bg-[#e3ee32] file:text-[#0e0e0e] file:font-bold"
                        />
                        <input
                          type="file"
                          name="subtitles"
                          accept=".vtt,text/vtt"
                          className="block w-full text-xs text-[#595954] file:mr-3 file:py-1.5 file:px-3 file:border file:border-[#d9d9d4] file:bg-[#ffffff] file:text-[#0e0e0e] file:font-semibold"
                        />
                        <button
                          type="submit"
                          disabled={uploadingVideo}
                          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0e0e0e] text-[#ffffff] text-xs font-bold"
                        >
                          <Upload className="w-3.5 h-3.5 text-[#e3ee32]" />{" "}
                          Upload MP4
                        </button>
                      </form>

                      <div className="space-y-3 p-4 bg-[#f7f7f2] border border-[#e7e7e1] rounded-lg">
                        <div className="text-xs font-bold text-[#0e0e0e]">
                          Attach YouTube or Video URL
                        </div>
                        <input
                          type="url"
                          value={videoUrlInput}
                          onChange={(e) => setVideoUrlInput(e.target.value)}
                          placeholder="https://youtu.be/... or https://.../video.mp4"
                          className="w-full px-3 py-2 bg-[#ffffff] border border-[#80807a] focus:border-[#0e0e0e] text-xs text-[#0e0e0e] focus:outline-none rounded-lg"
                        />
                        <button
                          type="button"
                          disabled={uploadingVideo}
                          onClick={() => handleAttachUrl(activeLesson)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0e0e0e] text-[#ffffff] text-xs font-bold"
                        >
                          <LinkIcon className="w-3.5 h-3.5 text-[#e3ee32]" />{" "}
                          Attach URL
                        </button>
                      </div>
                    </div>

                    {videoFeedback && (
                      <div className="p-3 bg-[#f4f4ef] border border-[#e7e7e1] text-[#0e0e0e] text-xs font-semibold rounded-lg">
                        {videoFeedback}
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 4: INSTITUTIONAL QA, ACCESSIBILITY & SME SIGN-OFF */}
                {currentTab === "qa" && (
                  <InstitutionalCompliancePanel
                    lesson={activeLesson}
                    onReviewSaved={(smeReview: SmeReview) =>
                      patchLessonInState({ ...activeLesson, smeReview })
                    }
                  />
                )}
              </div>
            </div>

            {/* Bottom Complete + Next Lesson Bar */}
            <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => toggleCompleted(activeLesson)}
                className={`inline-flex items-center gap-2 h-10 px-4 text-sm font-semibold border transition-colors rounded-lg ${
                  activeLesson.completed
                    ? "bg-[#0e0e0e] border-[#0e0e0e] text-[#e3ee32]"
                    : "bg-white border-[#d9d9d3] text-[#0e0e0e] hover:border-[#0e0e0e]"
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                {activeLesson.completed ? "Lesson Completed" : "Mark Complete"}
              </button>

              {nextLesson && (
                <button
                  type="button"
                  onClick={() => {
                    if (!activeLesson.completed) toggleCompleted(activeLesson);
                    selectLesson(nextLesson.id);
                  }}
                  className="inline-flex max-w-full items-center gap-2 px-5 py-3 bg-[#e3ee32] hover:bg-[#d8e324] border border-[#e7e7e1] text-[#0e0e0e] text-left text-sm font-bold transition-colors rounded-lg"
                >
                  Next: {nextLesson.title} <ArrowUpRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </main>
      </div>

      {/* The AI tutor answers from this class's material. */}
      {tutorEnabled && (
      <TutorChat
        where={{
          kind: "lesson",
          lessonId: activeLesson.id,
          label: activeModule
            ? `Class ${course.modules.indexOf(activeModule) + 1} · Part ${partNumber}: ${activeLesson.title}`
            : activeLesson.title,
        }}
      />
      )}
    </div>
  );
}
