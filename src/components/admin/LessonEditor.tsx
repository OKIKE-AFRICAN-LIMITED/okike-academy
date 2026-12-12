"use client";

import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  ArrowDown,
  ArrowUp,
  Film,
  Link2,
  Loader2,
  Plus,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type { Lesson, QuizQuestion } from "@/lib/types";
import { btn } from "@/components/ui";
import { Feedback } from "./Feedback";
import { api, errMsg, iconBtn, inputCls, labelCls, textareaCls, uploadFile } from "./client";

type Tab = "content" | "takeaways" | "quiz" | "video";

/**
 * Side panel for editing one lesson: text, key takeaways, quiz and video.
 * Text, takeaways and quiz save together; video changes save at once.
 */
export function LessonEditor({
  lesson,
  classLabel,
  onClose,
  onSaved,
}: {
  lesson: Lesson;
  classLabel: string;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const [tab, setTab] = useState<Tab>("content");
  const [title, setTitle] = useState(lesson.title);
  const [content, setContent] = useState(lesson.contentMarkdown);
  const [takeaways, setTakeaways] = useState<string[]>(lesson.keyTakeaways);
  const [quiz, setQuiz] = useState<QuizQuestion[]>(lesson.quiz);
  const [preview, setPreview] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Video
  const [videoUrl, setVideoUrl] = useState(lesson.videoUrl);
  const [linkDraft, setLinkDraft] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);

  const touch = () => setDirty(true);
  const requestClose = () => (dirty ? setConfirmClose(true) : onClose());

  useEffect(() => {
    titleRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (dirty) setConfirmClose(true);
        else onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dirty, onClose]);

  async function save() {
    setSaving(true);
    setError(null);
    try {
      await api(`/api/lessons/${lesson.id}`, "PATCH", {
        title,
        contentMarkdown: content,
        keyTakeaways: takeaways.map((t) => t.trim()).filter(Boolean),
        quiz,
      });
      setDirty(false);
      setNotice("Lesson saved.");
      onSaved(`Saved “${title}”.`);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setSaving(false);
    }
  }

  async function setVideo(url: string) {
    await api(`/api/lessons/${lesson.id}/video`, "POST", { videoUrl: url });
    setVideoUrl(url);
    setNotice("Video saved. Students see it straight away.");
    onSaved(`Updated the video for “${title}”.`);
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    setNotice(null);
    setProgress(0);
    try {
      const url = await uploadFile(file, "video", setProgress);
      await setVideo(url);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setProgress(null);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function saveLink() {
    setError(null);
    try {
      if (!/^https?:\/\/\S+$/i.test(linkDraft.trim())) throw new Error("Paste a full link starting with https://");
      await setVideo(linkDraft.trim());
      setLinkDraft("");
    } catch (e) {
      setError(errMsg(e));
    }
  }

  async function removeVideo() {
    setError(null);
    try {
      await api(`/api/lessons/${lesson.id}/video`, "DELETE");
      setVideoUrl(null);
      setNotice("Video removed from this lesson.");
      onSaved(`Removed the video from “${title}”.`);
    } catch (e) {
      setError(errMsg(e));
    }
  }

  async function remove() {
    setSaving(true);
    try {
      await api(`/api/lessons/${lesson.id}`, "DELETE");
      onSaved(`Deleted “${lesson.title}”.`);
      onClose();
    } catch (e) {
      setError(errMsg(e));
      setSaving(false);
    }
  }

  // Quiz helpers
  const updateQ = (i: number, patch: Partial<QuizQuestion>) => {
    setQuiz((q) => q.map((x, j) => (j === i ? { ...x, ...patch } : x)));
    touch();
  };
  const moveQ = (i: number, d: -1 | 1) => {
    setQuiz((q) => {
      const n = [...q];
      [n[i], n[i + d]] = [n[i + d], n[i]];
      return n;
    });
    touch();
  };

  const tabs: { key: Tab; label: string; count?: number }[] = [
    { key: "content", label: "Lesson text" },
    { key: "takeaways", label: "Takeaways", count: takeaways.filter(Boolean).length },
    { key: "quiz", label: "Quiz", count: quiz.length },
    { key: "video", label: "Video" },
  ];

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label="Close lesson editor"
        className="absolute inset-0 bg-[#0e0e0e]/30 backdrop-blur-[1px]"
        onClick={requestClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="lesson-editor-title"
        className="relative w-full max-w-[680px] h-full bg-white shadow-[-12px_0_40px_rgba(0,0,0,0.12)] flex flex-col"
      >
        {/* Header */}
        <div className="px-6 pt-5 pb-4 border-b border-[#f0f0ea]">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#7a7a73]">{classLabel}</p>
              <h2 id="lesson-editor-title" className="mt-0.5 text-lg font-bold tracking-[-0.02em] truncate">
                Edit lesson
              </h2>
            </div>
            <button type="button" onClick={requestClose} className={iconBtn} aria-label="Close">
              <X className="w-4 h-4" aria-hidden />
            </button>
          </div>
          <div className="mt-4">
            <label htmlFor="lesson-title" className={labelCls}>
              Title
            </label>
            <input
              id="lesson-title"
              ref={titleRef}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                touch();
              }}
              className={inputCls}
            />
          </div>
          <div role="tablist" aria-label="Lesson parts" className="mt-4 flex gap-1 overflow-x-auto">
            {tabs.map((t) => (
              <button
                key={t.key}
                role="tab"
                type="button"
                aria-selected={tab === t.key}
                onClick={() => setTab(t.key)}
                className={`h-9 px-3.5 rounded-lg text-[13px] font-semibold whitespace-nowrap transition-colors ${
                  tab === t.key ? "bg-[#0e0e0e] text-white" : "text-[#595954] hover:bg-[#f4f4ef] hover:text-[#0e0e0e]"
                }`}
              >
                {t.label}
                {t.count !== undefined && (
                  <span className={`ml-1.5 text-[11px] ${tab === t.key ? "text-[#e3ee32]" : "text-[#9a9a93]"}`}>
                    {t.count}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          <Feedback error={error} notice={notice} onClose={() => (setError(null), setNotice(null))} />

          {tab === "content" && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="lesson-content" className="text-[13px] font-semibold">
                  Lesson notes
                </label>
                <div className="flex rounded-lg bg-[#f4f4ef] p-0.5 text-xs font-semibold">
                  {["Write", "Preview"].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPreview(m === "Preview")}
                      aria-pressed={preview === (m === "Preview")}
                      className={`h-7 px-3 rounded-md ${preview === (m === "Preview") ? "bg-white shadow-sm" : "text-[#595954]"}`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
              {preview ? (
                <div className="lesson-prose min-h-[420px] rounded-lg border border-[#e7e7e1] p-5">
                  {content.trim() ? (
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
                  ) : (
                    <p className="text-[#7a7a73]">Nothing written yet.</p>
                  )}
                </div>
              ) : (
                <textarea
                  id="lesson-content"
                  value={content}
                  onChange={(e) => {
                    setContent(e.target.value);
                    touch();
                  }}
                  rows={20}
                  spellCheck
                  className={`${textareaCls} font-mono text-[13px] min-h-[420px]`}
                  placeholder={"## Heading\n\nWrite the lesson notes here.\n\n- Bullet point\n- **Bold** for key words"}
                />
              )}
              <p className="mt-1.5 text-xs text-[#7a7a73]">
                Formatting: <code>## Heading</code>, <code>**bold**</code>, <code>- list item</code>, tables with{" "}
                <code>| a | b |</code>.
              </p>
            </div>
          )}

          {tab === "takeaways" && (
            <div className="space-y-2.5">
              <p className="text-sm text-[#595954]">Short points shown under the lesson notes.</p>
              {takeaways.map((t, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="w-6 text-xs font-semibold text-[#9a9a93] text-right">{i + 1}</span>
                  <input
                    value={t}
                    aria-label={`Takeaway ${i + 1}`}
                    onChange={(e) => {
                      setTakeaways((list) => list.map((x, j) => (j === i ? e.target.value : x)));
                      touch();
                    }}
                    className={inputCls}
                  />
                  <button
                    type="button"
                    className={iconBtn}
                    aria-label={`Remove takeaway ${i + 1}`}
                    onClick={() => {
                      setTakeaways((list) => list.filter((_, j) => j !== i));
                      touch();
                    }}
                  >
                    <Trash2 className="w-4 h-4" aria-hidden />
                  </button>
                </div>
              ))}
              <button
                type="button"
                className={btn.soft}
                onClick={() => {
                  setTakeaways((list) => [...list, ""]);
                  touch();
                }}
              >
                <Plus className="w-4 h-4" aria-hidden /> Add takeaway
              </button>
            </div>
          )}

          {tab === "quiz" && (
            <div className="space-y-4">
              <p className="text-sm text-[#595954]">
                Questions appear in the lesson’s Quiz tab. Usually only the last lesson of a class has a quiz.
              </p>
              {quiz.map((q, i) => (
                <fieldset key={i} className="rounded-xl border border-[#e7e7e1] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <legend className="text-[13px] font-semibold">Question {i + 1}</legend>
                    <div className="flex">
                      <button type="button" className={iconBtn} disabled={i === 0} onClick={() => moveQ(i, -1)} aria-label={`Move question ${i + 1} up`}>
                        <ArrowUp className="w-4 h-4" aria-hidden />
                      </button>
                      <button type="button" className={iconBtn} disabled={i === quiz.length - 1} onClick={() => moveQ(i, 1)} aria-label={`Move question ${i + 1} down`}>
                        <ArrowDown className="w-4 h-4" aria-hidden />
                      </button>
                      <button
                        type="button"
                        className={iconBtn}
                        aria-label={`Delete question ${i + 1}`}
                        onClick={() => {
                          setQuiz((list) => list.filter((_, j) => j !== i));
                          touch();
                        }}
                      >
                        <Trash2 className="w-4 h-4" aria-hidden />
                      </button>
                    </div>
                  </div>
                  <textarea
                    value={q.question}
                    aria-label={`Question ${i + 1} text`}
                    rows={2}
                    onChange={(e) => updateQ(i, { question: e.target.value })}
                    className={textareaCls}
                    placeholder="Ask a question"
                  />
                  <div className="space-y-2" role="radiogroup" aria-label={`Answers for question ${i + 1}`}>
                    <p className="text-xs text-[#7a7a73]">Answers. Select the correct one.</p>
                    {q.options.map((opt, oi) => (
                      <div key={oi} className="flex items-center gap-2">
                        <input
                          type="radio"
                          name={`correct-${i}`}
                          checked={q.correctIndex === oi}
                          onChange={() => updateQ(i, { correctIndex: oi })}
                          aria-label={`Answer ${oi + 1} is correct`}
                          className="w-4 h-4 accent-[#0e0e0e] shrink-0"
                        />
                        <input
                          value={opt}
                          aria-label={`Answer ${oi + 1}`}
                          onChange={(e) =>
                            updateQ(i, { options: q.options.map((o, k) => (k === oi ? e.target.value : o)) })
                          }
                          className={`${inputCls} ${q.correctIndex === oi ? "border-[#0e0e0e] bg-[#fbfde6]" : ""}`}
                        />
                        <button
                          type="button"
                          className={iconBtn}
                          disabled={q.options.length <= 2}
                          aria-label={`Remove answer ${oi + 1}`}
                          onClick={() => {
                            const options = q.options.filter((_, k) => k !== oi);
                            const correctIndex =
                              q.correctIndex === oi ? 0 : q.correctIndex > oi ? q.correctIndex - 1 : q.correctIndex;
                            updateQ(i, { options, correctIndex });
                          }}
                        >
                          <X className="w-4 h-4" aria-hidden />
                        </button>
                      </div>
                    ))}
                    {q.options.length < 6 && (
                      <button
                        type="button"
                        onClick={() => updateQ(i, { options: [...q.options, ""] })}
                        className="text-xs font-semibold text-[#0e0e0e] hover:underline underline-offset-4"
                      >
                        + Add answer
                      </button>
                    )}
                  </div>
                  <div>
                    <label className="text-xs text-[#7a7a73]" htmlFor={`expl-${i}`}>
                      Explanation shown after answering
                    </label>
                    <input
                      id={`expl-${i}`}
                      value={q.explanation}
                      onChange={(e) => updateQ(i, { explanation: e.target.value })}
                      className={`${inputCls} mt-1`}
                    />
                  </div>
                </fieldset>
              ))}
              <button
                type="button"
                className={btn.soft}
                onClick={() => {
                  setQuiz((list) => [...list, { question: "", options: ["", "", "", ""], correctIndex: 0, explanation: "" }]);
                  touch();
                }}
              >
                <Plus className="w-4 h-4" aria-hidden /> Add question
              </button>
            </div>
          )}

          {tab === "video" && (
            <div className="space-y-5">
              {videoUrl ? (
                <div className="space-y-2">
                  <video
                    key={videoUrl}
                    src={videoUrl}
                    controls
                    preload="metadata"
                    className="w-full aspect-video rounded-lg bg-[#0e0e0e]"
                  />
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs text-[#7a7a73] truncate">{videoUrl}</p>
                    <button type="button" onClick={removeVideo} className="shrink-0 text-xs font-semibold text-[#9b1c1c] hover:underline underline-offset-4">
                      Remove video
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-[#d9d9d3] bg-[#fafaf7] py-10 text-center">
                  <Film className="w-6 h-6 text-[#9a9a93]" aria-hidden />
                  <p className="text-sm font-semibold">No video yet</p>
                  <p className="text-xs text-[#7a7a73]">Upload a file or paste a link below.</p>
                </div>
              )}

              <div className="rounded-xl border border-[#e7e7e1] p-4 space-y-3">
                <p className="text-[13px] font-semibold">{videoUrl ? "Replace with a file" : "Upload a video file"}</p>
                <p className="text-xs text-[#7a7a73]">MP4 or WebM. It uploads straight to your Cloudinary storage.</p>
                <input
                  ref={fileRef}
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime"
                  className="sr-only"
                  id="lesson-video-file"
                  onChange={(e) => onFile(e.target.files?.[0])}
                />
                {progress !== null ? (
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-sm">
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden /> Uploading… {progress}%
                    </div>
                    <div className="h-1.5 rounded-full bg-[#ecece6] overflow-hidden">
                      <div className="h-full bg-[#0e0e0e] transition-[width]" style={{ width: `${progress}%` }} />
                    </div>
                  </div>
                ) : (
                  <label htmlFor="lesson-video-file" className={`${btn.soft} cursor-pointer`}>
                    <Upload className="w-4 h-4" aria-hidden /> Choose file
                  </label>
                )}
              </div>

              <div className="rounded-xl border border-[#e7e7e1] p-4 space-y-3">
                <label htmlFor="lesson-video-link" className="block text-[13px] font-semibold">
                  Or paste a video link
                </label>
                <div className="flex gap-2">
                  <input
                    id="lesson-video-link"
                    value={linkDraft}
                    onChange={(e) => setLinkDraft(e.target.value)}
                    placeholder="https://res.cloudinary.com/…/video.mp4"
                    className={inputCls}
                  />
                  <button type="button" onClick={saveLink} disabled={!linkDraft.trim()} className={btn.soft}>
                    <Link2 className="w-4 h-4" aria-hidden /> Use link
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-[#f0f0ea] px-6 py-4">
          {confirmClose ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-medium">You have unsaved changes.</p>
              <div className="flex gap-2">
                <button type="button" className={btn.soft} onClick={() => setConfirmClose(false)}>
                  Keep editing
                </button>
                <button type="button" className={`${btn.soft} text-[#9b1c1c]`} onClick={onClose}>
                  Discard
                </button>
              </div>
            </div>
          ) : confirmDelete ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-medium">Delete this lesson and students’ progress on it?</p>
              <div className="flex gap-2">
                <button type="button" className={btn.soft} onClick={() => setConfirmDelete(false)}>
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={saving}
                  className="inline-flex items-center gap-2 h-9 px-3.5 rounded-lg text-[13px] font-semibold bg-[#b31f1f] text-white hover:bg-[#9b1c1c]"
                  onClick={remove}
                >
                  Delete lesson
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#9b1c1c] hover:underline underline-offset-4"
              >
                <Trash2 className="w-4 h-4" aria-hidden /> Delete lesson
              </button>
              <div className="flex items-center gap-3">
                {dirty && <span className="text-xs text-[#7a7a73]">Unsaved changes</span>}
                <button type="button" onClick={save} disabled={saving || !dirty} className={btn.dark}>
                  {saving && <Loader2 className="w-4 h-4 animate-spin" aria-hidden />} Save lesson
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
