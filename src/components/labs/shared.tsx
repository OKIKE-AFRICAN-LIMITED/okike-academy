"use client";

import type { ReactNode } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import type { LabItemResult } from "@/lib/labs/catalog";

export type Answers = Record<string, unknown>;
export type Results = Record<string, LabItemResult>;

/** What every lab view receives from the runner. */
export interface LabViewProps<D> {
  data: D;
  answers: Answers;
  setAnswer: (key: string, value: unknown) => void;
  results: Results | null;
}

/** Sets a value inside a nested answer object, e.g. answers.items[id]. */
export function nested(answers: Answers, key: string): Answers {
  const v = answers[key];
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Answers) : {};
}

export function text(v: unknown): string {
  return typeof v === "string" ? v : typeof v === "number" ? String(v) : "";
}

/** Shows right or wrong, with the reason, once answers are checked. */
export function ResultNote({ result }: { result?: LabItemResult }) {
  if (!result) return null;
  return (
    <p
      className={`mt-2 flex items-start gap-2 rounded-lg px-3 py-2 text-[13px] leading-snug ${
        result.correct ? "bg-[#f4f8d6] text-[#3d4207]" : "bg-[#fff5f5] text-[#b31f1f]"
      }`}
    >
      {result.correct ? (
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      ) : (
        <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      )}
      <span>
        <span className="font-semibold">{result.correct ? "Correct. " : "Not quite. "}</span>
        {result.feedback}
      </span>
    </p>
  );
}

/** A question card. */
export function Question({ title, children }: { title?: ReactNode; children: ReactNode }) {
  return (
    <div className="rounded-xl border border-[#e7e7e1] bg-white p-4 sm:p-5">
      {title ? <div className="mb-3 text-[15px] font-medium leading-snug text-[#0e0e0e]">{title}</div> : null}
      {children}
    </div>
  );
}

/** A set of radio-style buttons; stores the chosen option text. */
export function Choices({
  name,
  options,
  value,
  onChange,
  inline = false,
}: {
  name: string;
  options: readonly string[];
  value: string;
  onChange: (v: string) => void;
  inline?: boolean;
}) {
  return (
    <div role="radiogroup" aria-label={name} className={inline ? "flex flex-wrap gap-2" : "grid gap-2"}>
      {options.map((opt) => {
        const on = value === opt;
        return (
          <button
            key={opt}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(opt)}
            className={`min-h-11 rounded-lg border px-3 py-2 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0e0e0e] ${
              on
                ? "border-[#0e0e0e] bg-[#0e0e0e] text-white"
                : "border-[#e7e7e1] bg-[#fafaf7] text-[#0e0e0e] hover:border-[#0e0e0e]"
            }`}
          >
            {opt}
          </button>
        );
      })}
    </div>
  );
}

export function Field({
  label,
  value,
  onChange,
  placeholder,
  mono = false,
  inputMode,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  mono?: boolean;
  inputMode?: "text" | "numeric" | "decimal";
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-[#0e0e0e]">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        inputMode={inputMode}
        autoComplete="off"
        spellCheck={false}
        className={`mt-1.5 h-11 w-full rounded-lg border border-[#d9d9d3] bg-white px-3 text-sm text-[#0e0e0e] outline-none focus:border-[#0e0e0e] ${
          mono ? "font-mono" : ""
        }`}
      />
    </label>
  );
}

export function Select({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <label className="block">
      <span className="text-[13px] text-[#595954]">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 h-11 w-full min-w-0 rounded-lg border border-[#d9d9d3] bg-white px-2.5 text-sm text-[#0e0e0e] outline-none focus:border-[#0e0e0e]"
      >
        <option value="">Choose…</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
