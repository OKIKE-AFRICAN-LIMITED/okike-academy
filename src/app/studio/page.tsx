import { redirect } from "next/navigation";

// Course management now lives in the instructor and admin dashboards.
export default function StudioPage() {
  redirect("/instructor");
}
