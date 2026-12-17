"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ArrowUpRight,
  Check,
  CircleDashed,
  Film,
  HelpCircle,
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import type { Course, CourseModule } from "@/lib/types";
import { videoPosterUrl } from "@/lib/media";
import { btn } from "@/components/ui";
import { PublishToggle } from "@/components/PublishToggle";
import { Feedback } from "./Feedback";
import { LessonEditor } from "./LessonEditor";
import { api, errMsg, iconBtn, inputCls, labelCls, textareaCls, uploadFile } from "./client";
import { startPageLoader } from "@/lib/page-loader";

const LEVELS = ["Beginner", "Intermediate", "Advanced", "All levels"];

/** Everything an admin or instructor can change about one course. */
export function CourseEditor({ course, isAdmin }: { course: Course; isAdmin: boolean }) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [openLessonId, setOpenLessonId] = useState<string | null>(null);

  const refresh = () => startTransition(() => router.refresh());
  async function run(key: string, fn: () => Promise<unknown>, success?: string) {
    setBusy(key);
    setError(null);
    setNotice(null);
    try {
      await fn();
      if (success) setNotice(success);
      refresh();
      return true;
    } catch (e) {
      setError(errMsg(e));
      return false;
    } finally {
      setBusy(null);
    }
  }

  const lessonCount = course.modules.reduce((n, m) => n + m.lessons.length, 0);
  const videoCount = course.modules.reduce((n, m) => n + m.lessons.filter((l) => l.videoUrl).length, 0);
  const firstVideo = course.modules.flatMap((m) => m.lessons).find((l) => l.videoUrl)?.videoUrl ?? null;

  const openLesson = (() => {
    for (const [mi, m] of course.modules.entries()) {
      const li = m.lessons.findIndex((l) => l.id === openLessonId);
      if (li >= 0) return { lesson: m.lessons[li], label: `Class ${mi + 1}: ${m.title} · Lesson ${li + 1}` };
    }
    return null;
  })();

  const moveModule = (i: number, d: -1 | 1) => {
    const ids = course.modules.map((m) => m.id);
    [ids[i], ids[i + d]] = [ids[i + d], ids[i]];
    run(`mod-move-${i}`, () => api(`/api/courses/${course.id}/modules`, "PATCH", { order: ids }), "Class order saved.");
  };
  const moveLesson = (m: CourseModule, i: number, d: -1 | 1) => {
    const ids = m.lessons.map((l) => l.id);
    [ids[i], ids[i + d]] = [ids[i + d], ids[i]];
    run(`les-move-${m.id}-${i}`, () => api(`/api/modules/${m.id}`, "PATCH", { lessonOrder: ids }), "Lesson order saved.");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Link href="/admin/courses" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#595954] hover:text-[#0e0e0e]">
          <ArrowLeft className="w-4 h-4" aria-hidden /> All courses
        </Link>
        <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-[28px] font-bold tracking-[-0.03em]">{course.title}</h1>
              <span
                className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                  course.published ? "bg-[#e3ee32] text-[#0e0e0e]" : "bg-[#f4f4ef] text-[#595954]"
                }`}
              >
                {course.published ? "Published" : "Draft"}
              </span>
            </div>
            <p className="mt-1 text-[15px] text-[#595954]">
              {course.modules.length} classes · {lessonCount} lessons · {videoCount}/{lessonCount} videos
            </p>
          </div>
          <div className="flex items-start gap-2">
            <Link href={`/courses/${course.id}`} className={btn.soft}>
              View as student <ArrowUpRight className="w-4 h-4" aria-hidden />
            </Link>
            <PublishToggle courseId={course.id} published={course.published} />
          </div>
        </div>
      </div>

      <div className="sticky top-[120px] lg:top-[72px] z-20">
        <Feedback error={error} notice={notice} onClose={() => (setError(null), setNotice(null))} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px] items-start">
        {/* Curriculum */}
        <section aria-labelledby="curriculum-title" className="space-y-4">
          <div className="flex items-end justify-between">
            <div>
              <h2 id="curriculum-title" className="text-lg font-bold tracking-[-0.02em]">
                Classes and lessons
              </h2>
              <p className="text-sm text-[#595954]">Students watch in this order. Use the arrows to reorder.</p>
            </div>
          </div>

          {course.modules.map((m, mi) => (
            <ClassCard
              key={m.id}
              module={m}
              index={mi}
              total={course.modules.length}
              busy={busy}
              onMove={(d) => moveModule(mi, d)}
              onMoveLesson={(li, d) => moveLesson(m, li, d)}
              onOpenLesson={setOpenLessonId}
              run={run}
            />
          ))}

          <AddClass courseId={course.id} run={run} busy={busy} />
        </section>

        {/* Details */}
        <aside className="space-y-6 xl:sticky xl:top-[96px]">
          <DetailsForm course={course} firstVideo={firstVideo} run={run} busy={busy} />
          {isAdmin && <DangerZone course={course} />}
        </aside>
      </div>

      {openLesson && (
        <LessonEditor
          key={openLesson.lesson.id}
          lesson={openLesson.lesson}
          classLabel={openLesson.label}
          onClose={() => setOpenLessonId(null)}
          onSaved={(msg) => {
            setNotice(msg);
            refresh();
          }}
        />
      )}
    </div>
  );
}

type Run = (key: string, fn: () => Promise<unknown>, success?: string) => Promise<boolean>;

function ClassCard({
  module: m,
  index,
  total,
  busy,
  onMove,
  onMoveLesson,
  onOpenLesson,
  run,
}: {
  module: CourseModule;
  index: number;
  total: number;
  busy: string | null;
  onMove: (d: -1 | 1) => void;
  onMoveLesson: (i: number, d: -1 | 1) => void;
  onOpenLesson: (id: string) => void;
  run: Run;
}) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(m.title);
  const [summary, setSummary] = useState(m.summary);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [newLesson, setNewLesson] = useState("");
  const [adding, setAdding] = useState(false);
  const withVideo = m.lessons.filter((l) => l.videoUrl).length;

  async function saveClass() {
    const ok = await run(`mod-save-${m.id}`, () => api(`/api/modules/${m.id}`, "PATCH", { title, summary }), "Class saved.");
    if (ok) setEditing(false);
  }
  async function addLesson() {
    if (!newLesson.trim()) return;
    const ok = await run(
      `les-add-${m.id}`,
      () => api(`/api/modules/${m.id}/lessons`, "POST", { title: newLesson }),
      `Added “${newLesson.trim()}”. Open it to add the video and notes.`
    );
    if (ok) {
      setNewLesson("");
      setAdding(false);
    }
  }

  return (
    <article className="rounded-xl border border-[#e7e7e1] bg-white">
      <header className="flex items-start gap-3 px-5 py-4 border-b border-[#f0f0ea]">
        <span className="mt-0.5 w-8 h-8 rounded-lg bg-[#f4f4ef] text-sm font-bold flex items-center justify-center shrink-0">
          {index + 1}
        </span>
        {editing ? (
          <div className="flex-1 space-y-2.5">
            <input aria-label="Class title" value={title} onChange={(e) => setTitle(e.target.value)} className={inputCls} />
            <textarea
              aria-label="Class summary"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              rows={2}
              className={textareaCls}
              placeholder="What this class covers"
            />
            <div className="flex gap-2">
              <button type="button" onClick={saveClass} disabled={busy === `mod-save-${m.id}`} className={btn.soft}>
                {busy === `mod-save-${m.id}` ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden /> : <Check className="w-4 h-4" aria-hidden />} Save
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditing(false);
                  setTitle(m.title);
                  setSummary(m.summary);
                }}
                className={btn.soft}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-[15px] leading-snug">{m.title}</h3>
            <p className="mt-0.5 text-xs text-[#7a7a73] line-clamp-2">
              {m.lessons.length} lessons · {withVideo}/{m.lessons.length} videos
              {m.summary ? ` · ${m.summary}` : ""}
            </p>
          </div>
        )}
        {!editing && (
          <div className="flex items-center shrink-0">
            <button type="button" className={iconBtn} disabled={index === 0 || !!busy} onClick={() => onMove(-1)} aria-label={`Move class ${index + 1} up`}>
              <ArrowUp className="w-4 h-4" aria-hidden />
            </button>
            <button type="button" className={iconBtn} disabled={index === total - 1 || !!busy} onClick={() => onMove(1)} aria-label={`Move class ${index + 1} down`}>
              <ArrowDown className="w-4 h-4" aria-hidden />
            </button>
            <button type="button" className={iconBtn} onClick={() => setEditing(true)} aria-label={`Rename class ${index + 1}`}>
              <Pencil className="w-4 h-4" aria-hidden />
            </button>
            <button type="button" className={iconBtn} onClick={() => setConfirmDelete(true)} aria-label={`Delete class ${index + 1}`}>
              <Trash2 className="w-4 h-4" aria-hidden />
            </button>
          </div>
        )}
      </header>

      {confirmDelete && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 bg-[#fff6f6] border-b border-[#f1c7c7]">
          <p className="text-sm">
            Delete <strong>{m.title}</strong> and its {m.lessons.length} lessons? Students’ progress on them is removed too.
          </p>
          <div className="flex gap-2">
            <button type="button" className={btn.soft} onClick={() => setConfirmDelete(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="inline-flex items-center gap-2 h-9 px-3.5 rounded-lg text-[13px] font-semibold bg-[#b31f1f] text-white hover:bg-[#9b1c1c]"
              onClick={() => run(`mod-del-${m.id}`, () => api(`/api/modules/${m.id}`, "DELETE"), `Deleted “${m.title}”.`)}
            >
              Delete class
            </button>
          </div>
        </div>
      )}

      <ol className="divide-y divide-[#f4f4ef]">
        {m.lessons.map((l, li) => (
          <li key={l.id} className="group flex items-center gap-3 px-5 py-2.5 hover:bg-[#fafaf7]">
            <span className="w-6 text-xs font-semibold text-[#9a9a93] text-right shrink-0">{li + 1}</span>
            <button
              type="button"
              onClick={() => onOpenLesson(l.id)}
              className="flex-1 min-w-0 text-left text-sm font-medium truncate hover:underline underline-offset-4"
            >
              {l.title}
            </button>
            <span className="hidden sm:flex items-center gap-1.5 shrink-0">
              {l.videoUrl ? (
                <span className="inline-flex items-center gap-1 rounded-md bg-[#f4f4ef] px-1.5 py-0.5 text-[11px] font-semibold text-[#0e0e0e]">
                  <Film className="w-3 h-3" aria-hidden /> Video
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-md bg-[#fff4e5] px-1.5 py-0.5 text-[11px] font-semibold text-[#8a4b00]">
                  <CircleDashed className="w-3 h-3" aria-hidden /> No video
                </span>
              )}
              {l.quiz.length > 0 && (
                <span className="inline-flex items-center gap-1 rounded-md bg-[#f4f4ef] px-1.5 py-0.5 text-[11px] font-semibold">
                  <HelpCircle className="w-3 h-3" aria-hidden /> {l.quiz.length}
                </span>
              )}
            </span>
            <span className="flex items-center shrink-0">
              <button type="button" className={iconBtn} disabled={li === 0 || !!busy} onClick={() => onMoveLesson(li, -1)} aria-label={`Move ${l.title} up`}>
                <ArrowUp className="w-4 h-4" aria-hidden />
              </button>
              <button type="button" className={iconBtn} disabled={li === m.lessons.length - 1 || !!busy} onClick={() => onMoveLesson(li, 1)} aria-label={`Move ${l.title} down`}>
                <ArrowDown className="w-4 h-4" aria-hidden />
              </button>
              <button type="button" onClick={() => onOpenLesson(l.id)} className="ml-1 h-8 px-3 rounded-lg border border-[#e7e7e1] bg-white text-xs font-semibold hover:border-[#0e0e0e]">
                Edit
              </button>
            </span>
          </li>
        ))}
        {m.lessons.length === 0 && <li className="px-5 py-4 text-sm text-[#7a7a73]">No lessons yet.</li>}
      </ol>

      <div className="px-5 py-3 border-t border-[#f0f0ea]">
        {adding ? (
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              addLesson();
            }}
          >
            <input
              autoFocus
              aria-label="New lesson title"
              value={newLesson}
              onChange={(e) => setNewLesson(e.target.value)}
              placeholder="Lesson title, e.g. 5. Subnetting"
              className={inputCls}
            />
            <button type="submit" disabled={!newLesson.trim() || busy === `les-add-${m.id}`} className={btn.soft}>
              {busy === `les-add-${m.id}` && <Loader2 className="w-4 h-4 animate-spin" aria-hidden />} Add
            </button>
            <button type="button" className={btn.soft} onClick={() => setAdding(false)}>
              Cancel
            </button>
          </form>
        ) : (
          <button type="button" onClick={() => setAdding(true)} className="inline-flex items-center gap-1.5 text-[13px] font-semibold hover:underline underline-offset-4">
            <Plus className="w-4 h-4" aria-hidden /> Add lesson
          </button>
        )}
      </div>
    </article>
  );
}

function AddClass({ courseId, run, busy }: { courseId: string; run: Run; busy: string | null }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full flex items-center justify-center gap-2 rounded-xl border border-dashed border-[#d9d9d3] py-4 text-sm font-semibold text-[#595954] hover:border-[#0e0e0e] hover:text-[#0e0e0e]"
      >
        <Plus className="w-4 h-4" aria-hidden /> Add a class
      </button>
    );
  }
  return (
    <form
      className="rounded-xl border border-[#e7e7e1] bg-white p-4 flex gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!title.trim()) return;
        const ok = await run("mod-add", () => api(`/api/courses/${courseId}/modules`, "POST", { title }), `Added class “${title.trim()}”.`);
        if (ok) {
          setTitle("");
          setOpen(false);
        }
      }}
    >
      <input autoFocus aria-label="New class title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Class title" className={inputCls} />
      <button type="submit" disabled={!title.trim() || busy === "mod-add"} className={btn.soft}>
        Add class
      </button>
      <button type="button" className={btn.soft} onClick={() => setOpen(false)}>
        Cancel
      </button>
    </form>
  );
}

function DetailsForm({
  course,
  firstVideo,
  run,
  busy,
}: {
  course: Course;
  firstVideo: string | null;
  run: Run;
  busy: string | null;
}) {
  const [title, setTitle] = useState(course.title);
  const [description, setDescription] = useState(course.description);
  const [topic, setTopic] = useState(course.topic);
  const [level, setLevel] = useState(course.level);
  const [hours, setHours] = useState(String(course.estimatedHours));
  const [cover, setCover] = useState(course.coverImageUrl ?? "");
  const [progress, setProgress] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const levels = LEVELS.includes(level) ? LEVELS : [level, ...LEVELS];
  const poster = videoPosterUrl(cover || firstVideo, { width: 640, height: 360 });
  const dirty =
    title !== course.title ||
    description !== course.description ||
    topic !== course.topic ||
    level !== course.level ||
    hours !== String(course.estimatedHours) ||
    cover !== (course.coverImageUrl ?? "");

  return (
    <form
      className="rounded-xl border border-[#e7e7e1] bg-white p-5 space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        run(
          "details",
          () =>
            api(`/api/courses/${course.id}`, "PATCH", {
              title,
              description,
              topic,
              level,
              estimatedHours: Number(hours),
              coverImageUrl: cover || null,
            }),
          "Course details saved."
        );
      }}
    >
      <h2 className="text-base font-bold">Course details</h2>

      <div>
        <span className={labelCls}>Cover picture</span>
        <div className="relative aspect-video rounded-lg overflow-hidden bg-[#f4f4ef] border border-[#e7e7e1]">
          {poster ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={poster} alt="Course cover" className="w-full h-full object-cover" />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-xs text-[#7a7a73]">No cover yet</div>
          )}
          {progress !== null && (
            <div className="absolute inset-0 bg-white/80 flex items-center justify-center text-sm font-semibold">
              <Loader2 className="w-4 h-4 animate-spin mr-2" aria-hidden /> {progress}%
            </div>
          )}
        </div>
        <p className="mt-1.5 text-xs text-[#7a7a73]">
          {cover ? "Using your uploaded picture." : "Using a frame from the first video."}
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          <label className={`${btn.soft} cursor-pointer`}>
            <ImagePlus className="w-4 h-4" aria-hidden /> Upload picture
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (!f) return;
                setUploadError(null);
                setProgress(0);
                try {
                  setCover(await uploadFile(f, "image", setProgress));
                } catch (err) {
                  setUploadError(errMsg(err));
                } finally {
                  setProgress(null);
                }
              }}
            />
          </label>
          {cover && (
            <button type="button" className={btn.soft} onClick={() => setCover("")}>
              Use video frame
            </button>
          )}
        </div>
        {uploadError && (
          <p role="alert" className="mt-1.5 text-xs text-[#9b1c1c]">
            {uploadError}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="c-title" className={labelCls}>
          Title
        </label>
        <input id="c-title" value={title} onChange={(e) => setTitle(e.target.value)} className={inputCls} required />
      </div>
      <div>
        <label htmlFor="c-desc" className={labelCls}>
          Description
        </label>
        <textarea id="c-desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={4} className={textareaCls} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="c-level" className={labelCls}>
            Level
          </label>
          <select id="c-level" value={level} onChange={(e) => setLevel(e.target.value)} className={inputCls}>
            {levels.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="c-hours" className={labelCls}>
            Length (hours)
          </label>
          <input
            id="c-hours"
            type="number"
            min={0}
            step={0.25}
            value={hours}
            onChange={(e) => setHours(e.target.value)}
            className={inputCls}
          />
        </div>
      </div>
      <div>
        <label htmlFor="c-topic" className={labelCls}>
          Topic
        </label>
        <input id="c-topic" value={topic} onChange={(e) => setTopic(e.target.value)} className={inputCls} />
      </div>
      <button type="submit" disabled={!dirty || busy === "details" || progress !== null} className={`${btn.dark} w-full`}>
        {busy === "details" && <Loader2 className="w-4 h-4 animate-spin" aria-hidden />} Save details
      </button>
    </form>
  );
}

function DangerZone({ course }: { course: Course }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="rounded-xl border border-[#f1c7c7] bg-white p-5 space-y-3">
      <h2 className="text-base font-bold text-[#9b1c1c]">Delete course</h2>
      <p className="text-sm text-[#595954]">
        Removes the course, all its lessons and every student’s progress. Videos stay in your Cloudinary storage.
      </p>
      {open ? (
        <div className="space-y-2">
          <label htmlFor="confirm-delete" className="block text-xs text-[#595954]">
            Type <strong className="text-[#0e0e0e]">{course.title}</strong> to confirm
          </label>
          <input id="confirm-delete" value={typed} onChange={(e) => setTyped(e.target.value)} className={inputCls} />
          {error && (
            <p role="alert" className="text-xs text-[#9b1c1c]">
              {error}
            </p>
          )}
          <div className="flex gap-2">
            <button type="button" className={btn.soft} onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button
              type="button"
              disabled={typed !== course.title || deleting}
              className="inline-flex items-center gap-2 h-9 px-3.5 rounded-lg text-[13px] font-semibold bg-[#b31f1f] text-white hover:bg-[#9b1c1c] disabled:opacity-40"
              onClick={async () => {
                setDeleting(true);
                try {
                  await api(`/api/courses/${course.id}`, "DELETE");
                  startPageLoader();
                  router.push("/admin/courses");
                  router.refresh();
                } catch (e) {
                  setError(errMsg(e));
                  setDeleting(false);
                }
              }}
            >
              {deleting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden />} Delete forever
            </button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => setOpen(true)} className={`${btn.soft} text-[#9b1c1c]`}>
          <Trash2 className="w-4 h-4" aria-hidden /> Delete this course
        </button>
      )}
    </div>
  );
}
