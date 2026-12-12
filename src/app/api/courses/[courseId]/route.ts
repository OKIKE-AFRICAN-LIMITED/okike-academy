import { requireStaffApi, requireUserApi } from "@/lib/auth";
import { NextResponse } from "next/server";
import {
  deleteCourse,
  getCourseById,
  queueCourseVideos,
  setCoursePublished,
} from "@/lib/db";

export async function GET(
  _request: Request,
  context: { params: Promise<{ courseId: string }> }
) {
  const auth = await requireUserApi();
  if (auth instanceof NextResponse) return auth;
  try {
    const { courseId } = await context.params;
    const course = await getCourseById(courseId, auth.id);
    if (!course || (!course.published && !auth.isStaff)) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    }
    return NextResponse.json({ course });
  } catch (err) {
    console.error("GET /api/courses/[courseId] error:", err);
    return NextResponse.json(
      { error: "Failed to load course" },
      { status: 500 }
    );
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ courseId: string }> }
) {
  const auth = await requireStaffApi();
  if (auth instanceof NextResponse) return auth;
  try {
    const { courseId } = await context.params;
    const body = await request.json().catch(() => ({}));
    if (body.action === "queue-videos") {
      const updated = await queueCourseVideos(courseId, body.videoModel);
      return NextResponse.json({ queuedCount: updated });
    }
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (err) {
    console.error("POST /api/courses/[courseId] error:", err);
    return NextResponse.json(
      { error: "Failed to update course" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ courseId: string }> }
) {
  const auth = await requireStaffApi();
  if (auth instanceof NextResponse) return auth;
  try {
    const { courseId } = await context.params;
    const body = await request.json().catch(() => ({}));
    if (typeof body.published !== "boolean") {
      return NextResponse.json(
        { error: "Send { published: true | false }" },
        { status: 400 }
      );
    }
    const ok = await setCoursePublished(courseId, body.published);
    if (!ok) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true, published: body.published });
  } catch (err) {
    console.error("PATCH /api/courses/[courseId] error:", err);
    return NextResponse.json(
      { error: "Failed to update course" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ courseId: string }> }
) {
  const auth = await requireStaffApi();
  if (auth instanceof NextResponse) return auth;
  try {
    const { courseId } = await context.params;
    await deleteCourse(courseId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/courses/[courseId] error:", err);
    return NextResponse.json(
      { error: "Failed to delete course" },
      { status: 500 }
    );
  }
}
