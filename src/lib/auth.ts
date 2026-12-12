import { cache } from "react";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/** Roles come from the shared Supabase `user_roles` table (app_role enum). */
export type AppRole = "admin" | "instructor" | "client";

export interface CurrentUser {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  roles: AppRole[];
  /** Admins and instructors can open the Studio and change courses. */
  isStaff: boolean;
  isAdmin: boolean;
}

/**
 * The signed-in user, or null. Cached per request so the layout, pages and
 * route handlers share one lookup. Suspended profiles are treated as signed out.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return null;
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const [rolesRes, profileRes] = await Promise.all([
    supabase.from("user_roles").select("role").eq("user_id", user.id),
    supabase
      .from("profiles")
      .select("full_name, avatar_url, is_suspended")
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  if (rolesRes.error) {
    console.error("user_roles lookup failed:", rolesRes.error.message);
  }
  if (profileRes.data?.is_suspended) return null;

  const roles = (rolesRes.data ?? []).map((r) => r.role as AppRole);
  const meta = user.user_metadata ?? {};
  const email = user.email ?? "";
  return {
    id: user.id,
    email,
    name:
      profileRes.data?.full_name ||
      meta.full_name ||
      meta.name ||
      email.split("@")[0],
    avatarUrl: profileRes.data?.avatar_url || meta.avatar_url || null,
    roles,
    isStaff: roles.includes("admin") || roles.includes("instructor"),
    isAdmin: roles.includes("admin"),
  };
});

/** For pages: send signed-out visitors to the login page, then back here. */
export async function requireUserPage(nextPath: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  return user;
}

/** For Studio pages: admins and instructors only. */
export async function requireStaffPage(nextPath: string): Promise<CurrentUser> {
  const user = await requireUserPage(nextPath);
  if (!user.isStaff) redirect("/dashboard");
  return user;
}

/** For the admin dashboard: admins only. */
export async function requireAdminPage(nextPath: string): Promise<CurrentUser> {
  const user = await requireUserPage(nextPath);
  if (!user.isAdmin) redirect(user.isStaff ? "/instructor" : "/dashboard");
  return user;
}

/** For API routes: returns the user, or a 401 response to send back. */
export async function requireUserApi(): Promise<CurrentUser | NextResponse> {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in" }, { status: 401 });
  }
  return user;
}

/** For API routes that change courses: admins and instructors only. */
export async function requireStaffApi(): Promise<CurrentUser | NextResponse> {
  const user = await requireUserApi();
  if (user instanceof NextResponse) return user;
  if (!user.isStaff) {
    return NextResponse.json(
      { error: "Only admins and instructors can do this" },
      { status: 403 }
    );
  }
  return user;
}
