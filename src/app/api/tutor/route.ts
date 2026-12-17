import { NextResponse } from "next/server";
import { requireUserApi, type CurrentUser } from "@/lib/auth";
import {
  getLessonById,
  getModuleContext,
  getTutorQuestionsToday,
  returnTutorQuestion,
  takeTutorQuestion,
} from "@/lib/db";
import { getLabInfo, labsForCourse } from "@/lib/labs/catalog";
import { buildSystemPrompt, cleanHistory, type TutorMaterial } from "@/lib/tutor/prompt";
import { configuredModels, streamTutorAnswer, TutorUnavailableError } from "@/lib/tutor/providers";

// Free models usually answer in a few seconds; leave room for a slow fallback.
export const maxDuration = 60;

const pad = (n: number) => String(n).padStart(2, "0");

/** Questions per learner per day (UTC). Staff get more for testing. */
function dailyLimit(user: CurrentUser): number {
  const n = Number(process.env.TUTOR_DAILY_LIMIT);
  const base = Number.isInteger(n) && n > 0 ? n : 40;
  return user.isStaff ? Math.max(base, 200) : base;
}

// A short burst limit per learner, kept in memory (per server instance).
const BURST = 5;
const BURST_WINDOW_MS = 60_000;
const recent = new Map<string, number[]>();
function tooFast(userId: string): boolean {
  const now = Date.now();
  const times = (recent.get(userId) ?? []).filter((t) => now - t < BURST_WINDOW_MS);
  if (times.length >= BURST) {
    recent.set(userId, times);
    return true;
  }
  times.push(now);
  recent.set(userId, times);
  if (recent.size > 5000) recent.clear();
  return false;
}

type Where = { kind: "lesson"; lessonId: string } | { kind: "lab"; labId: string };

function readWhere(body: Record<string, unknown>): Where | null {
  if (body.kind === "lesson" && typeof body.lessonId === "string" && body.lessonId.length < 200) {
    return { kind: "lesson", lessonId: body.lessonId };
  }
  if (body.kind === "lab" && typeof body.labId === "string" && body.labId.length < 100) {
    return { kind: "lab", labId: body.labId };
  }
  return null;
}

function classTitleOf(moduleTitle: string): string {
  return moduleTitle.replace(/^class\s+\d+\s*[:\-–]\s*/i, "").trim() || moduleTitle;
}

/** Loads the class material for a lesson or lab, or null if the learner can't open it. */
async function loadMaterial(where: Where, user: CurrentUser): Promise<TutorMaterial | null> {
  if (where.kind === "lesson") {
    const lesson = await getLessonById(where.lessonId);
    if (!lesson) return null;
    const ctx = await getModuleContext(lesson.moduleId);
    if (!ctx || (!ctx.coursePublished && !user.isStaff)) return null;
    const classNumber = ctx.orderIndex + 1;
    const lab = labsForCourse(ctx.courseId).find((l) => l.classNumber === classNumber);
    return {
      courseTitle: ctx.courseTitle,
      classNumber,
      classTitle: classTitleOf(ctx.moduleTitle),
      classSummary: ctx.moduleSummary,
      lessons: ctx.lessons.map((l) => ({ title: l.title, content: l.contentMarkdown, takeaways: l.keyTakeaways })),
      focusIndex: ctx.lessons.findIndex((l) => l.id === lesson.id),
      classLabTitle: lab?.title,
    };
  }

  // Labs: the class's lessons and the lab's public description only. The
  // answer banks are never loaded here, so the tutor can't leak them.
  const lab = getLabInfo(where.labId);
  if (!lab) return null;
  const ctx = await getModuleContext(`${lab.courseId}-class-${pad(lab.classNumber)}`);
  if (ctx && !ctx.coursePublished && !user.isStaff) return null;
  return {
    courseTitle: ctx?.courseTitle ?? "Cybersecurity Fundamentals",
    classNumber: lab.classNumber,
    classTitle: lab.classTitle,
    classSummary: ctx?.moduleSummary ?? "",
    lessons: (ctx?.lessons ?? []).map((l) => ({ title: l.title, content: l.contentMarkdown, takeaways: l.keyTakeaways })),
    lab: { title: lab.title, blurb: lab.blurb },
  };
}

/** GET /api/tutor → whether the tutor is switched on and how many questions are left today. */
export async function GET() {
  const user = await requireUserApi();
  if (user instanceof NextResponse) return user;
  const enabled = configuredModels(process.env).length > 0;
  const limit = dailyLimit(user);
  const used = enabled ? await getTutorQuestionsToday(user.id).catch(() => 0) : 0;
  return NextResponse.json({ enabled, limit, left: Math.max(limit - used, 0) });
}

/**
 * POST /api/tutor { kind: "lesson", lessonId | kind: "lab", labId, messages }
 * → the tutor's answer as streamed plain text.
 */
export async function POST(request: Request) {
  const user = await requireUserApi();
  if (user instanceof NextResponse) return user;

  const models = configuredModels(process.env);
  if (models.length === 0) {
    return NextResponse.json(
      { error: "The tutor isn't switched on yet. Please check back soon.", code: "off" },
      { status: 503 }
    );
  }

  let body: Record<string, unknown>;
  try {
    const parsed = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("bad");
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Send your question as JSON" }, { status: 400 });
  }
  const where = readWhere(body);
  const history = cleanHistory(body.messages);
  if (!where || !history) {
    return NextResponse.json({ error: "Missing the lesson or your question" }, { status: 400 });
  }

  if (tooFast(user.id)) {
    return NextResponse.json(
      { error: "That's a lot of questions at once. Take a moment to try the last answer, then ask again in a minute.", code: "slow" },
      { status: 429 }
    );
  }

  let material: TutorMaterial | null;
  try {
    material = await loadMaterial(where, user);
  } catch (err) {
    console.error("tutor: loading material failed:", err);
    return NextResponse.json({ error: "The tutor couldn't load this class. Please try again." }, { status: 500 });
  }
  if (!material) return NextResponse.json({ error: "Lesson not found" }, { status: 404 });

  const limit = dailyLimit(user);
  let used: number | null;
  try {
    used = await takeTutorQuestion(user.id, limit);
  } catch (err) {
    console.error("tutor: usage count failed:", err);
    return NextResponse.json({ error: "The tutor is busy. Please try again." }, { status: 500 });
  }
  if (used === null) {
    return NextResponse.json(
      {
        error: `You've asked ${limit} questions today, which is today's limit. Your questions reset at 1 AM. Meanwhile, rewatch the lesson or try the quiz.`,
        code: "limit",
      },
      { status: 429 }
    );
  }

  try {
    const { stream, model } = await streamTutorAnswer(
      [{ role: "system", content: buildSystemPrompt(material) }, ...history],
      models,
      { signal: request.signal }
    );
    return new Response(stream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Tutor-Left": String(Math.max(limit - used, 0)),
        "X-Tutor-Model": `${model.provider}/${model.model}`,
      },
    });
  } catch (err) {
    await returnTutorQuestion(user.id).catch(() => {});
    if (err instanceof TutorUnavailableError) {
      console.error("tutor:", err.message);
      return NextResponse.json(
        { error: "The tutor is very busy right now. Please try again in a few minutes.", code: "busy" },
        { status: 503 }
      );
    }
    console.error("tutor: unexpected error:", err);
    return NextResponse.json({ error: "The tutor couldn't answer. Please try again." }, { status: 500 });
  }
}
