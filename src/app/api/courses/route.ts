import { NextResponse } from "next/server";
import { listCourses } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const user = await getCurrentUser();
    // Drafts are only listed for admins and instructors.
    const includeDrafts = searchParams.get("all") === "1" && Boolean(user?.isStaff);
    const courses = await listCourses({ includeDrafts, userId: user?.id });
    return NextResponse.json({ courses });
  } catch (err) {
    console.error("GET /api/courses error:", err);
    return NextResponse.json(
      { error: "Failed to load courses" },
      { status: 500 }
    );
  }
}
