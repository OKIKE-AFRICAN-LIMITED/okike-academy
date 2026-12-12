import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const ROLES = ["admin", "instructor"] as const;
type StaffRole = (typeof ROLES)[number];
const isRole = (v: unknown): v is StaffRole => ROLES.includes(v as StaffRole);

/**
 * Give someone the admin or instructor role: { email, role }.
 * Writes go through the signed-in admin's Supabase session, so the main
 * site's own rules ("Admins manage roles") apply, and changes show there too.
 */
export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (auth instanceof NextResponse) return auth;
  const body = await request.json().catch(() => ({}));
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!email || !isRole(body.role)) {
    return NextResponse.json({ error: "Enter an email and pick admin or instructor" }, { status: 400 });
  }

  const supabase = await createSupabaseServerClient();
  const { data: profile, error: pErr } = await supabase
    .from("profiles")
    .select("user_id, full_name")
    .ilike("email", email)
    .maybeSingle();
  if (pErr) return NextResponse.json({ error: pErr.message }, { status: 500 });
  if (!profile) {
    return NextResponse.json(
      { error: "No Okike account uses that email. They need to sign up first." },
      { status: 404 }
    );
  }

  const { data: existing } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", profile.user_id)
    .eq("role", body.role);
  if (existing && existing.length > 0) {
    return NextResponse.json({ ok: true, already: true });
  }
  const { error } = await supabase.from("user_roles").insert({ user_id: profile.user_id, role: body.role });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

/** Take a role away: { userId, role }. You can't remove your own admin role. */
export async function DELETE(request: Request) {
  const auth = await requireAdminApi();
  if (auth instanceof NextResponse) return auth;
  const body = await request.json().catch(() => ({}));
  if (typeof body.userId !== "string" || !isRole(body.role)) {
    return NextResponse.json({ error: "Send { userId, role }" }, { status: 400 });
  }
  if (body.userId === auth.id && body.role === "admin") {
    return NextResponse.json({ error: "You can't remove your own admin role" }, { status: 400 });
  }
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("user_roles")
    .delete()
    .eq("user_id", body.userId)
    .eq("role", body.role);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
