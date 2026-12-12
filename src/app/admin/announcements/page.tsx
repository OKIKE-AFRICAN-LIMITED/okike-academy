import { requireAdminPage } from "@/lib/auth";
import { listAnnouncements } from "@/lib/db";
import { DashboardShell, DashHeader } from "@/components/dashboard/DashboardShell";
import { AnnouncementsManager } from "@/components/admin/AnnouncementsManager";

export const dynamic = "force-dynamic";
export const metadata = { title: "Announcements · Okike Academy" };

export default async function AnnouncementsPage() {
  const user = await requireAdminPage("/admin/announcements");
  const items = await listAnnouncements();
  return (
    <DashboardShell user={user} active="announcements">
      <DashHeader title="Announcements" subtitle="Tell every student about new lessons, deadlines or events." />
      <AnnouncementsManager items={items} />
    </DashboardShell>
  );
}
