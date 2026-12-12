import { requireAdminApi, requireStaffApi, requireUserApi } from "@/lib/auth";
import { NextResponse } from "next/server";
import {
  deleteCourse,
  getCourseById,
  queueCourseVideos,
  setCoursePublished,
  updateCourseDetails,
} from "@/lib/db";
import { str, url } from "@/lib/validate";

type Ctx = { params: Promise<{ courseId: string }> };

export async function GET(_request: Request, context: Ctx) {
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
    return NextResponse.json({ error: "Failed to load course" }, { status: 500 });
  }
}

export async function POST(request: Request, context: Ctx) {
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
    return NextResponse.json({ error: "Failed to update course" }, { status: 500 });
  }
}

/** Publish/unpublish, or edit the course's details (staff). */
export async function PATCH(request: Request, context: Ctx) {
  const auth = await requireStaffApi();
  if (auth instanceof NextResponse) return auth;
  try {
    const { courseId } = await context.params;
    const body = await request.json().catch(() => ({}));

    if (typeof body.published === "boolean") {
      const ok = await setCoursePublished(courseId, body.published);
      if (!ok) return NextResponse.json({ error: "Course not found" }, { status: 404 });
      return NextResponse.json({ ok: true, published: body.published });
    }

    let coverImageUrl: string | null | undefined;
    try {
      coverImageUrl = url(body.coverImageUrl);
    } catch (e) {
      return NextResponse.json({ error: (e as Error).message }, { status: 400 });
    }
    const title = str(body.title, 200);
    if (title === "") return NextResponse.json({ error: "The course needs a title" }, { status: 400 });
    const hours = body.estimatedHours === undefined ? undefined : Number(body.estimatedHours);
    if (hours !== undefined && (!Number.isFinite(hours) || hours < 0 || hours > 1000)) {
      return NextResponse.json({ error: "Course length must be a number of hours" }, { status: 400 });
    }
    const ok = await updateCourseDetails(courseId, {
      title,
      description: str(body.description, 4000),
      topic: str(body.topic, 200),
      level: str(body.level, 50),
      estimatedHours: hours,
      coverImageUrl,
    });
    if (!ok) return NextResponse.json({ error: "Course not found" }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("PATCH /api/courses/[courseId] error:", err);
    return NextResponse.json({ error: "Failed to update course" }, { status: 500 });
  }
}

/** Deleting a whole course is admin only. */
export async function DELETE(_request: Request, context: Ctx) {
  const auth = await requireAdminApi();
  if (auth instanceof NextResponse) return auth;
  try {
    const { courseId } = await context.params;
    await deleteCourse(courseId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/courses/[courseId] error:", err);
    return NextResponse.json({ error: "Failed to delete course" }, { status: 500 });
  }
}
