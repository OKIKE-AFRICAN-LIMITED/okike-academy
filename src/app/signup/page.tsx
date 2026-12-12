import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { safeNextPath } from "@/lib/safe-next";
import { AuthForm } from "@/components/AuthForm";
import { AuthShell } from "@/components/AuthShell";

export const metadata = { title: "Create account · Okike Academy" };

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const query = await searchParams;
  const next = safeNextPath(typeof query.next === "string" ? query.next : null);
  if (await getCurrentUser()) redirect(next);
  const initialError =
    query.error === "link"
      ? "That sign-in link has expired or was already used. Please try again."
      : null;

  return (
    <AuthShell eyebrow="Okike Academy · Sign up" title="Create your account">
      <AuthForm mode="signup" next={next} initialError={initialError} />
    </AuthShell>
  );
}
