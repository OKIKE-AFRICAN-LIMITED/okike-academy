import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AppRole } from "@/lib/auth";

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  roles: AppRole[];
}

/**
 * Admins and instructors from the shared Supabase roles. Reads go through the
 * signed-in admin's session, so Supabase's own rules decide what is visible.
 */
export async function getTeam(): Promise<TeamMember[]> {
  const supabase = await createSupabaseServerClient();
  const { data: roles } = await supabase
    .from("user_roles")
    .select("user_id, role")
    .in("role", ["admin", "instructor"]);
  const ids = [...new Set((roles ?? []).map((r) => r.user_id as string))];
  if (ids.length === 0) return [];
  const { data: profiles } = await supabase
    .from("profiles")
    .select("user_id, full_name, email")
    .in("user_id", ids);
  return ids
    .map((id) => {
      const p = profiles?.find((x) => x.user_id === id);
      return {
        id,
        name: (p?.full_name as string) || (p?.email as string) || "Unknown",
        email: (p?.email as string) || "",
        roles: (roles ?? []).filter((x) => x.user_id === id).map((x) => x.role as AppRole),
      };
    })
    .sort((a, b) => {
      const ra = a.roles.includes("admin") ? 0 : 1;
      const rb = b.roles.includes("admin") ? 0 : 1;
      return ra - rb || a.name.localeCompare(b.name);
    });
}

/** The roles one person has. */
export async function getRolesFor(userId: string): Promise<AppRole[]> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.from("user_roles").select("role").eq("user_id", userId);
  return (data ?? []).map((r) => r.role as AppRole);
}
