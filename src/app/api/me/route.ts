import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** What the academy sees for the signed-in user (their own data only). */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ signedIn: false });
  return NextResponse.json({
    signedIn: true,
    email: user.email,
    name: user.name,
    roles: user.roles,
    canOpenStudio: user.isStaff,
  });
}
