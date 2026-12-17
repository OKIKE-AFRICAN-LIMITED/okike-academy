// Free AI providers for the tutor, tried in order until one answers.
//
// Groq, Google Gemini and OpenRouter all speak the OpenAI chat format, so one
// small fetch client covers them; no extra packages are needed. Free tiers
// have daily caps that change often, so several models are chained: when one
// is out of quota (HTTP 429) or down, the next one takes the question.
//
// Kept free of imports so it can be tested with plain Node.

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface TutorModel {
  provider: "groq" | "gemini" | "openrouter";
  baseUrl: string;
  apiKey: string;
  model: string;
  /** Extra request fields for this model (e.g. less "thinking" for speed). */
  extra?: Record<string, unknown>;
}

type Env = Record<string, string | undefined>;

const DEFAULT_GROQ_MODELS = [
  "llama-3.3-70b-versatile",
  "openai/gpt-oss-120b",
  "openai/gpt-oss-20b",
  "llama-3.1-8b-instant",
];
const DEFAULT_GEMINI_MODELS = ["gemini-2.5-flash-lite", "gemini-2.5-flash"];

function list(value: string | undefined, fallback: string[]): string[] {
  if (!value?.trim()) return fallback;
  return value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function extraFor(provider: TutorModel["provider"], model: string): Record<string, unknown> | undefined {
  // Reasoning models answer faster and use fewer tokens with light thinking.
  if (provider === "groq" && model.startsWith("openai/gpt-oss")) return { reasoning_effort: "low" };
  if (provider === "gemini" && model === "gemini-2.5-flash") return { reasoning_effort: "low" };
  return undefined;
}

/** The models the tutor may use, in the order it tries them. Empty = tutor off. */
export function configuredModels(env: Env): TutorModel[] {
  const out: TutorModel[] = [];
  const groqKey = env.GROQ_API_KEY?.trim();
  if (groqKey) {
    for (const model of list(env.TUTOR_GROQ_MODELS, DEFAULT_GROQ_MODELS)) {
      out.push({ provider: "groq", baseUrl: "https://api.groq.com/openai/v1", apiKey: groqKey, model, extra: extraFor("groq", model) });
    }
  }
  const geminiKey = env.GEMINI_API_KEY?.trim();
  if (geminiKey) {
    for (const model of list(env.TUTOR_GEMINI_MODELS, DEFAULT_GEMINI_MODELS)) {
      out.push({
        provider: "gemini",
        baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
        apiKey: geminiKey,
        model,
        extra: extraFor("gemini", model),
      });
    }
  }
  // OpenRouter's free models change often, so they are only used when named.
  const orKey = env.OPENROUTER_API_KEY?.trim();
  if (orKey) {
    for (const model of list(env.TUTOR_OPENROUTER_MODELS, [])) {
      out.push({ provider: "openrouter", baseUrl: "https://openrouter.ai/api/v1", apiKey: orKey, model });
    }
  }
  return out;
}

/** True when at least one free AI key is set, so the tutor can be shown. */
export function tutorEnabled(env: Env): boolean {
  return configuredModels(env).length > 0;
}

export class TutorUnavailableError extends Error {
  readonly attempts: string[];
  constructor(attempts: string[]) {
    super(`No tutor model answered (${attempts.join("; ")})`);
    this.attempts = attempts;
  }
}

export interface StreamOptions {
  maxTokens?: number;
  temperature?: number;
  /** How long to wait for a model to start answering before trying the next. */
  firstByteTimeoutMs?: number;
  signal?: AbortSignal;
  fetchImpl?: typeof fetch;
}

/**
 * Sends the conversation to the first model that accepts it and returns its
 * answer as a stream of plain text. Throws TutorUnavailableError when every
 * model refused or failed before answering.
 */
export async function streamTutorAnswer(
  messages: ChatMessage[],
  models: TutorModel[],
  opts: StreamOptions = {}
): Promise<{ stream: ReadableStream<Uint8Array>; model: TutorModel }> {
  const doFetch = opts.fetchImpl ?? fetch;
  const attempts: string[] = [];

  for (const m of models) {
    if (opts.signal?.aborted) break;
    const controller = new AbortController();
    const onAbort = () => controller.abort();
    opts.signal?.addEventListener("abort", onAbort);
    const timer = setTimeout(() => controller.abort(), opts.firstByteTimeoutMs ?? 20000);
    try {
      const res = await doFetch(`${m.baseUrl}/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${m.apiKey}` },
        body: JSON.stringify({
          model: m.model,
          messages,
          stream: true,
          max_tokens: opts.maxTokens ?? 700,
          temperature: opts.temperature ?? 0.4,
          ...(m.extra ?? {}),
        }),
        signal: controller.signal,
      });
      if (!res.ok || !res.body) {
        attempts.push(`${m.provider}/${m.model}: HTTP ${res.status}`);
        await res.body?.cancel().catch(() => {});
        continue;
      }
      clearTimeout(timer);
      return { stream: sseToText(res.body, () => opts.signal?.removeEventListener("abort", onAbort)), model: m };
    } catch (err) {
      attempts.push(`${m.provider}/${m.model}: ${err instanceof Error ? err.name : "error"}`);
    } finally {
      clearTimeout(timer);
    }
    opts.signal?.removeEventListener("abort", onAbort);
  }
  throw new TutorUnavailableError(attempts);
}

const EMPTY_ANSWER = "Sorry, I couldn't come up with an answer. Please ask again.";

/** Turns an OpenAI-style event stream into the plain answer text. */
export function sseToText(body: ReadableStream<Uint8Array>, onDone?: () => void): ReadableStream<Uint8Array> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let buffer = "";
  let sentAny = false;

  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        for (;;) {
          const { value, done } = await reader.read();
          if (done) {
            const text = parseEvents(buffer + "\n", true).text;
            if (text) controller.enqueue(encoder.encode(text));
            if (!sentAny && !text) {
              controller.enqueue(encoder.encode(EMPTY_ANSWER));
            }
            onDone?.();
            controller.close();
            return;
          }
          buffer += decoder.decode(value, { stream: true });
          const { text, rest, finished } = parseEvents(buffer, false);
          buffer = rest;
          if (text) {
            sentAny = true;
            controller.enqueue(encoder.encode(text));
          }
          if (finished) {
            if (!sentAny) controller.enqueue(encoder.encode(EMPTY_ANSWER));
            await reader.cancel().catch(() => {});
            onDone?.();
            controller.close();
            return;
          }
          if (text) return;
        }
      } catch {
        controller.enqueue(encoder.encode("\n\n_(The answer was cut off. Please ask again.)_"));
        onDone?.();
        controller.close();
      }
    },
    async cancel() {
      await reader.cancel().catch(() => {});
      onDone?.();
    },
  });
}

/** Reads the complete `data:` lines in `buffer`; returns the text and what's left over. */
export function parseEvents(buffer: string, final: boolean): { text: string; rest: string; finished: boolean } {
  const lines = buffer.split(/\r?\n/);
  const rest = final ? "" : (lines.pop() ?? "");
  let text = "";
  let finished = false;
  for (const raw of lines) {
    const line = raw.trim();
    if (!line.startsWith("data:")) continue;
    const data = line.slice(5).trim();
    if (data === "[DONE]") {
      finished = true;
      break;
    }
    try {
      const json = JSON.parse(data) as { choices?: { delta?: { content?: unknown } }[] };
      const piece = json.choices?.[0]?.delta?.content;
      if (typeof piece === "string") text += piece;
    } catch {
      // Ignore keep-alive comments and half-sent lines.
    }
  }
  return { text, rest, finished };
}
