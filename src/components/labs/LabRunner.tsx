"use client";

import { useCallback, useRef, useState, type ComponentType } from "react";
import { Loader2, RefreshCw, RotateCcw, Trophy } from "lucide-react";
import { btn } from "@/components/ui";
import { passMark, type LabId, type LabInfo, type LabProgress, type LabResult } from "@/lib/labs/catalog";
import type { Answers, LabViewProps, Results } from "./shared";
import { CasesView, HashView, InboxView, LayersView, RiskView, SpotView, SubnetView } from "./views";
import { NetView, OddView } from "./terminal";

export interface LabInstanceView {
  labId: LabId;
  round: number;
  maxScore: number;
  data: unknown;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const VIEWS: Record<LabId, ComponentType<LabViewProps<any>>> = {
  "spot-the-problem": SpotView,
  "hash-it-break-it": HashView,
  "risk-register": RiskView,
  "case-files": CasesView,
  "odd-process": OddView,
  "phishing-inbox": InboxView,
  "packet-journey": NetView,
  "layer-sorter": LayersView,
  "subnet-drills": SubnetView,
};

export function LabRunner({
  lab,
  initialInstance,
  initialProgress,
}: {
  lab: LabInfo;
  initialInstance: LabInstanceView;
  initialProgress: LabProgress | null;
}) {
  const [instance, setInstance] = useState(initialInstance);
  const [answers, setAnswers] = useState<Answers>({});
  const [result, setResult] = useState<LabResult | null>(null);
  const [progress, setProgress] = useState<LabProgress | null>(initialProgress);
  const [busy, setBusy] = useState<"check" | "new" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const scoreRef = useRef<HTMLDivElement>(null);

  const setAnswer = useCallback((key: string, value: unknown) => {
    setAnswers((a) => ({ ...a, [key]: value }));
  }, []);

  const results: Results | null = result ? Object.fromEntries(result.items.map((i) => [i.id, i])) : null;
  const View = VIEWS[lab.id];

  async function check() {
    setBusy("check");
    setError(null);
    try {
      const res = await fetch(`/api/labs/${lab.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ round: instance.round, answers }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || "Couldn't check your answers. Try again.");
      setResult(body.result as LabResult);
      setProgress(body.progress as LabProgress);
      requestAnimationFrame(() => scoreRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't check your answers. Try again.");
    } finally {
      setBusy(null);
    }
  }

  async function newQuestions() {
    setBusy("new");
    setError(null);
    try {
      const res = await fetch(`/api/labs/${lab.id}?round=${instance.round + 1}`);
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || "Couldn't load new questions.");
      setInstance(body.instance as LabInstanceView);
      setAnswers({});
      setResult(null);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't load new questions.");
    } finally {
      setBusy(null);
    }
  }

  function startAgain() {
    setAnswers({});
    setResult(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const need = passMark(instance.maxScore);

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-[#595954]">
        <span>Pass mark: {need} of {instance.maxScore}</span>
        {progress ? (
          <span className="inline-flex items-center gap-1.5">
            {progress.passed ? <Trophy className="h-4 w-4 text-[#0e0e0e]" aria-hidden /> : null}
            Best so far: {progress.bestScore} of {progress.maxScore}
            {progress.passed ? " (passed)" : ""}
          </span>
        ) : null}
      </div>

      <div ref={scoreRef} className="scroll-mt-24">
        {result ? (
          <div className={`rounded-xl p-5 ${result.passed ? "bg-[#0e0e0e] text-white" : "border border-[#e7e7e1] bg-white"}`}>
            <p className={`text-2xl font-semibold ${result.passed ? "text-[#e3ee32]" : "text-[#0e0e0e]"}`}>
              {result.score} of {result.maxScore}
            </p>
            <p className={`mt-1 text-sm ${result.passed ? "text-white/80" : "text-[#595954]"}`}>
              {result.passed
                ? "You passed this lab. The notes under each question explain the answers."
                : `You need ${need} to pass. Read the notes under each question, fix your answers and check again.`}
            </p>
          </div>
        ) : null}
      </div>

      <View data={instance.data} answers={answers} setAnswer={setAnswer} results={results} />

      {error ? <p className="rounded-lg bg-[#fff5f5] px-3 py-2 text-sm text-[#b31f1f]">{error}</p> : null}

      <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap gap-2 border-t border-[#e7e7e1] bg-[#f7f7f2]/95 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur sm:mx-0 sm:rounded-xl sm:border sm:pb-3">
        <button type="button" onClick={check} disabled={busy !== null} className={btn.lime}>
          {busy === "check" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
          {result ? "Check again" : "Check my answers"}
        </button>
        {result ? (
          <button type="button" onClick={startAgain} disabled={busy !== null} className={btn.outline}>
            <RotateCcw className="h-4 w-4" aria-hidden /> Clear answers
          </button>
        ) : null}
        {lab.replayable ? (
          <button type="button" onClick={newQuestions} disabled={busy !== null} className={btn.outline}>
            {busy === "new" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <RefreshCw className="h-4 w-4" aria-hidden />}
            New questions
          </button>
        ) : null}
      </div>
    </div>
  );
}
