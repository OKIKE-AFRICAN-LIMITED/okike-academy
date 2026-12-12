import { requireStaffApi } from "@/lib/auth";
import { NextResponse } from "next/server";
import { deleteModule, reorderLessons, updateModule } from "@/lib/db";
import { str } from "@/lib/validate";

type Ctx = { params: Promise<{ moduleId: string }> };

/** Rename a class, edit its summary, or save its lesson order ({ lessonOrder: [...] }). */
export async function PATCH(request: Request, context: Ctx) {
  const auth = await requireStaffApi();
  if (auth instanceof NextResponse) return auth;
  const { moduleId } = await context.params;
  const body = await request.json().catch(() => ({}));

  if (body.lessonOrder !== undefined) {
    if (!Array.isArray(body.lessonOrder) || body.lessonOrder.some((x: unknown) => typeof x !== "string")) {
      return NextResponse.json({ error: "Send { lessonOrder: [lessonId, ...] }" }, { status: 400 });
    }
    await reorderLessons(moduleId, body.lessonOrder);
    return NextResponse.json({ ok: true });
  }

  const title = str(body.title, 200);
  if (title === "") return NextResponse.json({ error: "The class needs a title" }, { status: 400 });
  const ok = await updateModule(moduleId, { title, summary: str(body.summary, 2000) });
  if (!ok) return NextResponse.json({ error: "Class not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(_request: Request, context: Ctx) {
  const auth = await requireStaffApi();
  if (auth instanceof NextResponse) return auth;
  const { moduleId } = await context.params;
  await deleteModule(moduleId);
  return NextResponse.json({ ok: true });
}
