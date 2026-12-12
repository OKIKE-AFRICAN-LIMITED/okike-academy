import { requireAdminPage } from "@/lib/auth";
import { getTeam } from "@/lib/team";
import { DashboardShell, DashHeader } from "@/components/dashboard/DashboardShell";
import { TeamManager } from "@/components/admin/TeamManager";

export const dynamic = "force-dynamic";
export const metadata = { title: "Team and roles · Okike Academy" };

export default async function TeamPage() {
  const user = await requireAdminPage("/admin/team");
  const team = await getTeam();
  return (
    <DashboardShell user={user} active="team">
      <DashHeader title="Team and roles" subtitle="Choose who can teach and who can run the academy." />
      <TeamManager team={team} currentUserId={user.id} />
    </DashboardShell>
  );
}
