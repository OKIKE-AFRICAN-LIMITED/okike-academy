import { requireStaffApi, requireUserApi } from "@/lib/auth";
import { NextResponse } from "next/server";
import { getLessonById, setLessonProgress, updateLesson } from "@/lib/db";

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
    const updated = await updateLesson(lessonId, {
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
