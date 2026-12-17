import { NextResponse } from "next/server";
import { requireUserApi, type CurrentUser } from "@/lib/auth";
import { getCourseById, getLabProgressForCourse, saveLabAttempt } from "@/lib/db";
import { getLabInfo, type LabInfo } from "@/lib/labs/catalog";
import { buildLabInstance, markLab } from "@/lib/labs/engine";

type Context = { params: Promise<{ labId: string }> };

const MAX_ROUND = 100000;

/** A lab is open when its course exists here and is published (staff see drafts). */
async function openLab(labId: string, user: CurrentUser): Promise<LabInfo | NextResponse> {
  const lab = getLabInfo(labId);
  if (!lab) return NextResponse.json({ error: "Lab not found" }, { status: 404 });
  const course = await getCourseById(lab.courseId);
  if (!course || (!course.published && !user.isStaff)) {
    return NextResponse.json({ error: "Lab not found" }, { status: 404 });
  }
  return lab;
}

/** Only replayable labs deal other rounds; the rest always use round 0. */
function readRound(lab: LabInfo, value: unknown): number | null {
  const n = typeof value === "string" ? Number(value) : value;
  if (n === undefined || n === null || n === "") return 0;
  if (typeof n !== "number" || !Number.isInteger(n) || n < 0 || n > MAX_ROUND) return null;
  return lab.replayable ? n : 0;
}

/** GET /api/labs/:labId?round=N → this learner's version of the lab and their progress. */
export async function GET(request: Request, context: Context) {
  const user = await requireUserApi();
  if (user instanceof NextResponse) return user;
  try {
    const { labId } = await context.params;
    const lab = await openLab(labId, user);
    if (lab instanceof NextResponse) return lab;
    const round = readRound(lab, new URL(request.url).searchParams.get("round"));
    if (round === null) return NextResponse.json({ error: "Bad round" }, { status: 400 });
    const progress = await getLabProgressForCourse(user.id, lab.courseId);
    return NextResponse.json({
      instance: buildLabInstance(lab.id, user.id, round),
      progress: progress[lab.id] ?? null,
    });
  } catch (err) {
    console.error("GET /api/labs/[labId] error:", err);
    return NextResponse.json({ error: "Failed to load the lab" }, { status: 500 });
  }
}

/** POST /api/labs/:labId { round, answers } → marks the answers and saves the attempt. */
export async function POST(request: Request, context: Context) {
  const user = await requireUserApi();
  if (user instanceof NextResponse) return user;
  try {
    const { labId } = await context.params;
    const lab = await openLab(labId, user);
    if (lab instanceof NextResponse) return lab;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Send your answers as JSON" }, { status: 400 });
    }
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Send your answers as JSON" }, { status: 400 });
    }
    const { round: rawRound, answers } = body as { round?: unknown; answers?: unknown };
    const round = readRound(lab, rawRound);
    if (round === null) return NextResponse.json({ error: "Bad round" }, { status: 400 });
    if (!answers || typeof answers !== "object" || Array.isArray(answers)) {
      return NextResponse.json({ error: "Missing answers" }, { status: 400 });
    }
    if (JSON.stringify(answers).length > 20000) {
      return NextResponse.json({ error: "Answers are too long" }, { status: 413 });
    }

    const result = markLab(lab.id, user.id, round, answers as Record<string, unknown>);
    const progress = await saveLabAttempt(
      user.id,
      lab.id,
      lab.courseId,
      result.score,
      result.maxScore,
      result.passed
    );
    return NextResponse.json({ result, progress });
  } catch (err) {
    console.error("POST /api/labs/[labId] error:", err);
    return NextResponse.json({ error: "Failed to check your answers" }, { status: 500 });
  }
}
