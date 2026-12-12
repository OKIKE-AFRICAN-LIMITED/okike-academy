import { requireStaffApi } from "@/lib/auth";
import { NextResponse } from "next/server";
import { addModule, reorderModules } from "@/lib/db";
import { str } from "@/lib/validate";

type Ctx = { params: Promise<{ courseId: string }> };

/** Adds a class to the end of the course. */
export async function POST(request: Request, context: Ctx) {
  const auth = await requireStaffApi();
  if (auth instanceof NextResponse) return auth;
  const { courseId } = await context.params;
  const body = await request.json().catch(() => ({}));
  const title = str(body.title, 200);
  if (!title) return NextResponse.json({ error: "The class needs a title" }, { status: 400 });
  const id = await addModule(courseId, title, str(body.summary, 2000) || "");
  if (!id) return NextResponse.json({ error: "Course not found" }, { status: 404 });
  return NextResponse.json({ id });
}

/** Saves the order of the classes: { order: [moduleId, ...] }. */
export async function PATCH(request: Request, context: Ctx) {
  const auth = await requireStaffApi();
  if (auth instanceof NextResponse) return auth;
  const { courseId } = await context.params;
  const body = await request.json().catch(() => ({}));
  if (!Array.isArray(body.order) || body.order.some((x: unknown) => typeof x !== "string")) {
    return NextResponse.json({ error: "Send { order: [classId, ...] }" }, { status: 400 });
  }
  await reorderModules(courseId, body.order);
  return NextResponse.json({ ok: true });
}
