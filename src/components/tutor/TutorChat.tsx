"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ArrowUp, GraduationCap, Loader2, RotateCcw, Square, X } from "lucide-react";

export type TutorWhere =
  | { kind: "lesson"; lessonId: string; label: string }
  | { kind: "lab"; labId: string; label: string };

interface Msg {
  role: "user" | "assistant";
  content: string;
  /** Shown in red; not sent back to the tutor. */
  error?: boolean;
}

interface Status {
  enabled: boolean;
  limit: number;
  left: number;
}

const MAX_CHARS = 1000;
const KEEP = 30;

const STARTERS = {
  lesson: ["Explain this part in simple words", "Give me a real-life example", "Quiz me on this part"],
  lab: ["How do I start this lab?", "Explain the idea behind this lab", "I'm stuck. Can I have a hint?"],
};

function storageKey(where: TutorWhere): string {
  return `okike-tutor:${where.kind}:${where.kind === "lesson" ? where.lessonId : where.labId}`;
}

function loadSaved(where: TutorWhere): Msg[] {
  try {
    const raw = localStorage.getItem(storageKey(where));
    const parsed = raw ? (JSON.parse(raw) as Msg[]) : [];
    return Array.isArray(parsed) ? parsed.filter((m) => m && typeof m.content === "string") : [];
  } catch {
    return [];
  }
}

/**
 * The "Ask the tutor" button and chat panel. One conversation per lesson or
 * lab, kept on the learner's device.
 */
export function TutorChat({ where }: { where: TutorWhere }) {
  const key = storageKey(where);
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<Status | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const keyRef = useRef(key);

  useEffect(() => {
    if (loadedKey !== key) return;
    try {
      const keep = messages.filter((m) => !m.error).slice(-KEEP);
      if (keep.length) localStorage.setItem(key, JSON.stringify(keep));
      else localStorage.removeItem(key);
    } catch {
      // Storage full or blocked: the chat still works for this visit.
    }
  }, [messages, key, loadedKey]);

  // Switch to this lesson's conversation when the lesson changes, and stop an
  // answer that is still coming for the previous one.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads saved chat from the device
    keyRef.current = key;
    setMessages(loadSaved(where));
    setLoadedKey(key);
    setInput("");
    return () => abortRef.current?.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    if (!open || status) return;
    fetch("/api/tutor")
      .then((r) => (r.ok ? r.json() : null))
      .then((s: Status | null) => s && setStatus(s))
      .catch(() => {});
  }, [open, status]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus({ preventScroll: true });
    const onKey = (e: globalThis.KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    // On phones the panel fills the screen; stop the page behind it scrolling.
    const small = window.matchMedia("(max-width: 639px)").matches;
    const prev = document.body.style.overflow;
    if (small) document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, open]);

  const send = useCallback(
    async (text: string) => {
      const question = text.trim().slice(0, MAX_CHARS);
      if (!question || busy) return;
      const history = [...messages.filter((m) => !m.error), { role: "user" as const, content: question }];
      setMessages([...history, { role: "assistant", content: "" }]);
      setInput("");
      setBusy(true);
      const controller = new AbortController();
      abortRef.current = controller;

      const askedFor = key;
      // Only touch this conversation, even if the learner has moved to another lesson.
      const setLast = (fn: (m: Msg) => Msg) => {
        if (keyRef.current !== askedFor) return;
        setMessages((all) => (all.length ? [...all.slice(0, -1), fn(all[all.length - 1])] : all));
      };

      try {
        const res = await fetch("/api/tutor", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...(where.kind === "lesson" ? { kind: "lesson", lessonId: where.lessonId } : { kind: "lab", labId: where.labId }),
            messages: history.slice(-10).map(({ role, content }) => ({ role, content })),
          }),
          signal: controller.signal,
        });
        if (!res.ok || !res.body) {
          const data = (await res.json().catch(() => null)) as { error?: string; code?: string } | null;
          if (data?.code === "off") setStatus((s) => (s ? { ...s, enabled: false } : s));
          if (data?.code === "limit") setStatus((s) => (s ? { ...s, left: 0 } : s));
          setLast(() => ({
            role: "assistant",
            content: data?.error || "Sorry, the tutor couldn't answer. Please try again.",
            error: true,
          }));
          return;
        }
        const left = Number(res.headers.get("X-Tutor-Left"));
        if (Number.isFinite(left)) setStatus((s) => (s ? { ...s, left } : s));

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          const piece = decoder.decode(value, { stream: true });
          if (piece) setLast((m) => ({ ...m, content: m.content + piece }));
        }
      } catch (err) {
        if ((err as Error)?.name === "AbortError") {
          setLast((m) => (m.content ? m : { ...m, content: "_(Stopped.)_" }));
        } else {
          setLast((m) =>
            m.content
              ? { ...m, content: m.content + "\n\n_(The connection dropped. Please ask again.)_" }
              : { role: "assistant", content: "The connection dropped. Check your internet and try again.", error: true }
          );
        }
      } finally {
        setBusy(false);
        abortRef.current = null;
      }
    },
    [busy, messages, where, key]
  );

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void send(input);
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void send(input);
    }
  }

  function newChat() {
    abortRef.current?.abort();
    setMessages([]);
    inputRef.current?.focus();
  }

  const off = status?.enabled === false;
  const outOfQuestions = status?.enabled && status.left <= 0;
  const starters = STARTERS[where.kind];

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed z-30 right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] sm:right-6 sm:bottom-6 inline-flex items-center gap-2 h-12 pl-3.5 pr-4 rounded-full bg-[#0e0e0e] text-white text-sm font-semibold shadow-[0_10px_30px_rgba(14,14,14,0.25)] hover:bg-[#2b2b28] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e0e0e]"
          aria-label="Ask the tutor a question about this lesson"
        >
          <GraduationCap className="w-5 h-5 text-[#e3ee32]" aria-hidden />
          Ask the tutor
        </button>
      )}

      {open && (
        <section
          role="dialog"
          aria-label="OKIKE tutor"
          className="fixed z-[65] inset-0 sm:inset-auto sm:right-6 sm:bottom-6 sm:w-[420px] sm:h-[min(680px,calc(100dvh-7rem))] flex flex-col bg-white sm:rounded-xl sm:border sm:border-[#e7e7e1] shadow-[0_18px_50px_rgba(14,14,14,0.22)] pt-[env(safe-area-inset-top)] sm:pt-0 overflow-hidden"
        >
          <header className="flex items-center gap-3 px-4 py-3 border-b border-[#e7e7e1] bg-[#0e0e0e] text-white">
            <span className="grid place-items-center w-9 h-9 rounded-full bg-[#e3ee32] text-[#0e0e0e] shrink-0">
              <GraduationCap className="w-5 h-5" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">OKIKE Tutor</span>
              <span className="block text-xs text-white/65 truncate">{where.label}</span>
            </span>
            {messages.length > 0 && (
              <button
                type="button"
                onClick={newChat}
                className="inline-flex items-center gap-1.5 h-9 px-2.5 rounded-lg text-xs font-semibold text-white/80 hover:text-white hover:bg-white/10"
                aria-label="Start a new chat"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden /> New
              </button>
            )}
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="grid place-items-center w-10 h-10 rounded-lg text-white/80 hover:text-white hover:bg-white/10"
              aria-label="Close the tutor"
            >
              <X className="w-5 h-5" aria-hidden />
            </button>
          </header>

          <div ref={listRef} className="flex-1 overflow-y-auto overscroll-contain px-4 py-4 space-y-3 bg-[#fafaf7]" aria-live="polite">
            {messages.length === 0 && (
              <div className="space-y-3">
                <div className="rounded-xl bg-white border border-[#e7e7e1] px-4 py-3 text-[14px] leading-relaxed text-[#2b2b28]">
                  {where.kind === "lab" ? (
                    <>
                      Stuck on this lab? Ask me about the ideas behind it. I give hints, not answers, so your score
                      stays your own.
                    </>
                  ) : (
                    <>
                      Hi! I&apos;m your tutor for this class. Ask me anything about the lesson, and I&apos;ll explain it
                      as many times as you need.
                    </>
                  )}
                </div>
                {!off && !outOfQuestions && (
                  <div className="flex flex-wrap gap-2">
                    {starters.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => void send(s)}
                        disabled={busy}
                        className="text-left text-[13px] font-medium px-3 py-2 rounded-lg border border-[#d9d9d3] bg-white text-[#0e0e0e] hover:border-[#0e0e0e] disabled:opacity-60"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {messages.map((m, i) =>
              m.role === "user" ? (
                <div key={i} className="flex justify-end">
                  <p className="max-w-[85%] whitespace-pre-wrap break-words rounded-xl rounded-br-sm bg-[#0e0e0e] text-white px-3.5 py-2.5 text-[14px] leading-relaxed">
                    {m.content}
                  </p>
                </div>
              ) : (
                <div key={i} className="flex">
                  <div
                    className={`max-w-[92%] min-w-0 rounded-xl rounded-bl-sm border px-3.5 py-2.5 text-[14px] leading-relaxed ${
                      m.error ? "border-[#f1c9c3] bg-[#fdf3f1] text-[#8a2a1c]" : "border-[#e7e7e1] bg-white text-[#2b2b28]"
                    }`}
                  >
                    {m.content ? (
                      <div className="tutor-prose break-words">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content}</ReactMarkdown>
                      </div>
                    ) : (
                      <span className="inline-flex items-center gap-2 text-[#80807a]">
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden /> Thinking…
                      </span>
                    )}
                  </div>
                </div>
              )
            )}
          </div>

          <form onSubmit={onSubmit} className="border-t border-[#e7e7e1] bg-white px-3 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:pb-3">
            {off ? (
              <p className="px-1 pb-1 text-[13px] text-[#595954]">The tutor isn&apos;t switched on yet. Please check back soon.</p>
            ) : outOfQuestions ? (
              <p className="px-1 pb-1 text-[13px] text-[#595954]">
                You&apos;ve used today&apos;s {status?.limit} questions. They reset at 1 AM.
              </p>
            ) : (
              <>
                <div className="flex items-end gap-2">
                  <label htmlFor="tutor-input" className="sr-only">
                    Your question
                  </label>
                  <textarea
                    id="tutor-input"
                    ref={inputRef}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={onKeyDown}
                    rows={1}
                    maxLength={MAX_CHARS}
                    placeholder={where.kind === "lab" ? "Ask for a hint…" : "Ask about this lesson…"}
                    className="flex-1 min-w-0 resize-none max-h-32 rounded-lg border border-[#d9d9d3] bg-white px-3 py-2.5 text-base sm:text-[14px] leading-snug text-[#0e0e0e] placeholder:text-[#9a9a93] focus:outline-none focus:border-[#0e0e0e] [field-sizing:content]"
                  />
                  {busy ? (
                    <button
                      type="button"
                      onClick={() => abortRef.current?.abort()}
                      className="grid place-items-center w-11 h-11 shrink-0 rounded-lg border border-[#d9d9d3] text-[#0e0e0e] hover:border-[#0e0e0e]"
                      aria-label="Stop the answer"
                    >
                      <Square className="w-4 h-4" aria-hidden />
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={!input.trim()}
                      className="grid place-items-center w-11 h-11 shrink-0 rounded-lg bg-[#e3ee32] text-[#0e0e0e] hover:bg-[#d6e11f] disabled:opacity-50"
                      aria-label="Send your question"
                    >
                      <ArrowUp className="w-5 h-5" aria-hidden />
                    </button>
                  )}
                </div>
                <p className="mt-2 px-1 text-[11px] text-[#80807a]">
                  The tutor is an AI and can make mistakes.
                  {status?.enabled ? ` ${status.left} question${status.left === 1 ? "" : "s"} left today.` : ""}
                </p>
              </>
            )}
          </form>
        </section>
      )}
    </>
  );
}
