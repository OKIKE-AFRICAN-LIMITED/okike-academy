import { requireStaffApi, requireUserApi } from "@/lib/auth";
import { NextResponse } from "next/server";
import { deleteLesson, getLessonById, setLessonProgress, updateLesson } from "@/lib/db";
import { quiz as checkQuiz, str } from "@/lib/validate";
import type { QuizQuestion } from "@/lib/types";

export async function GET(
  _request: Request,
  context: { params: Promise<{ lessonId: string }> }
) {
  const auth = await requireUserApi();
  if (auth instanceof NextResponse) return auth;
  try {
    const { lessonId } = await context.params;
    const lesson = await getLessonById(lessonId);
    if (!lesson) {
      return NextResponse.json({ error: "Lesson not found" }, { status: 404 });
    }
    return NextResponse.json({ lesson });
  } catch (err) {
    console.error("GET /api/lessons/[lessonId] error:", err);
    return NextResponse.json(
      { error: "Failed to load lesson" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ lessonId: string }> }
) {
  try {
    const { lessonId } = await context.params;
    const body = await request.json();

    // Learners: mark a lesson done / not done for themselves only.
    if (typeof body.completed === "boolean") {
      const user = await requireUserApi();
      if (user instanceof NextResponse) return user;
      const ok = await setLessonProgress(user.id, lessonId, body.completed);
      if (!ok) {
        return NextResponse.json({ error: "Lesson not found" }, { status: 404 });
      }
      const lesson = await getLessonById(lessonId);
      return NextResponse.json({
        lesson: lesson ? { ...lesson, completed: body.completed } : null,
      });
    }

    // Everything else changes the lesson for everyone: staff only.
    const staff = await requireStaffApi();
    if (staff instanceof NextResponse) return staff;

    const title = str(body.title, 200);
    if (title === "") {
      return NextResponse.json({ error: "The lesson needs a title" }, { status: 400 });
    }
    let quiz: QuizQuestion[] | undefined;
    try {
      quiz = body.quiz === undefined ? undefined : checkQuiz(body.quiz);
    } catch (e) {
      return NextResponse.json({ error: (e as Error).message }, { status: 400 });
    }
    const keyTakeaways = Array.isArray(body.keyTakeaways)
      ? body.keyTakeaways.map((t: unknown) => str(t, 500)).filter(Boolean)
      : undefined;

    const updated = await updateLesson(lessonId, {
      title,
      contentMarkdown: str(body.contentMarkdown, 100000),
      keyTakeaways,
      quiz,
      videoStatus: body.videoStatus,
      videoModel: body.videoModel,
      videoError: body.videoError,
      videoStoryboard: Array.isArray(body.videoStoryboard)
        ? body.videoStoryboard
        : undefined,
    });
    if (!updated) {
      return NextResponse.json({ error: "Lesson not found" }, { status: 404 });
    }
    return NextResponse.json({ lesson: updated });
  } catch (err) {
    console.error("PATCH /api/lessons/[lessonId] error:", err);
    return NextResponse.json(
      { error: "Failed to update lesson" },
      { status: 500 }
    );
  }
}

/** Removes a lesson and everyone's progress on it (staff). */
export async function DELETE(
  _request: Request,
  context: { params: Promise<{ lessonId: string }> }
) {
  const staff = await requireStaffApi();
  if (staff instanceof NextResponse) return staff;
  const { lessonId } = await context.params;
  await deleteLesson(lessonId);
  return NextResponse.json({ ok: true });
}
