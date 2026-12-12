import { requireStaffApi } from "@/lib/auth";
import { NextResponse } from "next/server";
import { addLesson } from "@/lib/db";
import { str } from "@/lib/validate";

/** Adds an empty lesson to the end of a class. */
export async function POST(request: Request, context: { params: Promise<{ moduleId: string }> }) {
  const auth = await requireStaffApi();
  if (auth instanceof NextResponse) return auth;
  const { moduleId } = await context.params;
  const body = await request.json().catch(() => ({}));
  const title = str(body.title, 200);
  if (!title) return NextResponse.json({ error: "The lesson needs a title" }, { status: 400 });
  const id = await addLesson(moduleId, title);
  if (!id) return NextResponse.json({ error: "Class not found" }, { status: 404 });
  return NextResponse.json({ id });
}
