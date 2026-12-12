import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { createAnnouncement } from "@/lib/db";
import { str, url } from "@/lib/validate";

/** Post a notice for all students: { title, body, linkUrl?, linkLabel? }. */
export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (auth instanceof NextResponse) return auth;
  const body = await request.json().catch(() => ({}));
  const title = str(body.title, 120);
  const text = str(body.body, 1000);
  if (!title || !text) {
    return NextResponse.json({ error: "Add a title and a message" }, { status: 400 });
  }
  let linkUrl: string | null | undefined;
  try {
    linkUrl = url(body.linkUrl);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
  const id = await createAnnouncement({
    title,
    body: text,
    linkUrl,
    linkLabel: str(body.linkLabel, 40) || null,
    createdBy: auth.name,
  });
  return NextResponse.json({ id });
}
