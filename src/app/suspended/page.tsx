import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { Ban } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Access suspended · Okike Academy" };

export default async function SuspendedPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!user.suspended) redirect("/dashboard");
  return (
    <main className="flex-1 flex items-center justify-center px-5 py-20 bg-[#fafaf7]">
      <div className="max-w-md w-full rounded-xl border border-[#e7e7e1] bg-white p-8 text-center">
        <span className="mx-auto w-12 h-12 rounded-full bg-[#fff0f0] text-[#9b1c1c] flex items-center justify-center">
          <Ban className="w-5 h-5" aria-hidden />
        </span>
        <h1 className="mt-4 text-xl font-bold tracking-[-0.02em]">Your access is on hold</h1>
        <p className="mt-2 text-sm text-[#595954]">
          An administrator has suspended {user.email} from Okike Academy. If you think this is a mistake, contact Okike
          support.
        </p>
        <a href="https://okikeenterprises.com" className="mt-6 inline-flex h-11 px-5 items-center rounded-lg bg-[#0e0e0e] text-white text-sm font-semibold hover:bg-[#2b2b28]">
          Contact support
        </a>
      </div>
    </main>
  );
}
