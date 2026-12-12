import { requireStaffPage } from "@/lib/auth";

// Studio tool: admins and instructors only.
export default async function Layout({ children }: { children: React.ReactNode }) {
  await requireStaffPage("/video-studio");
  return children;
}
