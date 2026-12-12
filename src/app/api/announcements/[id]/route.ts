import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { deleteAnnouncement, setAnnouncementActive } from "@/lib/db";

type Ctx = { params: Promise<{ id: string }> };

/** Show or hide a notice: { active: boolean }. */
export async function PATCH(request: Request, context: Ctx) {
  const auth = await requireAdminApi();
  if (auth instanceof NextResponse) return auth;
  const { id } = await context.params;
  const body = await request.json().catch(() => ({}));
  if (typeof body.active !== "boolean") {
    return NextResponse.json({ error: "Send { active: true | false }" }, { status: 400 });
  }
  const ok = await setAnnouncementActive(id, body.active);
  if (!ok) return NextResponse.json({ error: "Announcement not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(_request: Request, context: Ctx) {
  const auth = await requireAdminApi();
  if (auth instanceof NextResponse) return auth;
  const { id } = await context.params;
  await deleteAnnouncement(id);
  return NextResponse.json({ ok: true });
}
