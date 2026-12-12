import type { QuizQuestion } from "./types";

/** Trimmed string, or undefined when the value isn't a string. */
export function str(v: unknown, max = 20000): string | undefined {
  return typeof v === "string" ? v.trim().slice(0, max) : undefined;
}

/** A web address that starts with http(s), or null for empty. Throws on anything else. */
export function url(v: unknown): string | null | undefined {
  if (v === undefined) return undefined;
  if (v === null || v === "") return null;
  if (typeof v !== "string" || !/^https?:\/\/\S+$/i.test(v.trim())) {
    throw new Error("Links must start with http:// or https://");
  }
  return v.trim();
}

/** Checks quiz questions sent from the lesson editor. Throws with a readable message. */
export function quiz(v: unknown): QuizQuestion[] {
  if (!Array.isArray(v)) throw new Error("Quiz must be a list of questions");
  return v.map((q, i) => {
    const n = i + 1;
    const question = str(q?.question, 500);
    if (!question) throw new Error(`Question ${n} needs some text`);
    const options = Array.isArray(q?.options) ? q.options.map((o: unknown) => str(o, 300) || "") : [];
    if (options.length < 2 || options.some((o: string) => !o)) {
      throw new Error(`Question ${n} needs at least 2 answers, none empty`);
    }
    const correctIndex = Number(q?.correctIndex);
    if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex >= options.length) {
      throw new Error(`Pick the correct answer for question ${n}`);
    }
    return { question, options, correctIndex, explanation: str(q?.explanation, 1000) || "" };
  });
}
