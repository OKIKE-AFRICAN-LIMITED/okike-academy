import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { getLearner, resetLearnerProgress, setLearnerSuspended } from "@/lib/db";
import { getRolesFor } from "@/lib/team";

type Ctx = { params: Promise<{ userId: string }> };

/** Suspend or restore a student: { suspended: boolean }. */
export async function PATCH(request: Request, context: Ctx) {
  const auth = await requireAdminApi();
  if (auth instanceof NextResponse) return auth;
  const { userId } = await context.params;
  const body = await request.json().catch(() => ({}));
  if (typeof body.suspended !== "boolean") {
    return NextResponse.json({ error: "Send { suspended: true | false }" }, { status: 400 });
  }
  if (body.suspended) {
    if (userId === auth.id) {
      return NextResponse.json({ error: "You can't suspend yourself" }, { status: 400 });
    }
    const roles = await getRolesFor(userId);
    if (roles.includes("admin") || roles.includes("instructor")) {
      return NextResponse.json(
        { error: "Remove this person's admin or instructor role before suspending them" },
        { status: 400 }
      );
    }
  }
  if (!(await getLearner(userId))) {
    return NextResponse.json({ error: "Student not found" }, { status: 404 });
  }
  await setLearnerSuspended(userId, body.suspended);
  return NextResponse.json({ ok: true, suspended: body.suspended });
}

/** Clear progress: { action: "reset", courseId?: string } (no courseId = every course). */
export async function POST(request: Request, context: Ctx) {
  const auth = await requireAdminApi();
  if (auth instanceof NextResponse) return auth;
  const { userId } = await context.params;
  const body = await request.json().catch(() => ({}));
  if (body.action !== "reset") {
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  }
  const removed = await resetLearnerProgress(
    userId,
    typeof body.courseId === "string" ? body.courseId : undefined
  );
  return NextResponse.json({ ok: true, removed });
}
