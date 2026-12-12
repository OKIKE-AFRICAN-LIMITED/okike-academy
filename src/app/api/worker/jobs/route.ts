import { isWorkerAuthorized } from "@/lib/worker-auth";
import { NextResponse } from "next/server";
import { listVideoJobs } from "@/lib/db";

export async function GET(request: Request) {
  if (!(await isWorkerAuthorized(request))) {
    return NextResponse.json({ error: "Unauthorized worker" }, { status: 401 });
  }
  try {
    const { searchParams } = new URL(request.url);
    const onlyQueued = searchParams.get("queued") === "true";
    const jobs = await listVideoJobs(onlyQueued);
    return NextResponse.json({ jobs });
  } catch (err) {
    console.error("GET /api/worker/jobs error:", err);
    return NextResponse.json(
      { error: "Failed to load video jobs" },
      { status: 500 }
    );
  }
}
