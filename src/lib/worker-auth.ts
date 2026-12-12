import { timingSafeEqual } from "node:crypto";
import { getCurrentUser } from "@/lib/auth";

/**
 * Who may use the /api/worker/* job endpoints:
 * - the video worker, sending the `x-worker-key` header that matches
 *   WORKER_API_KEY, or
 * - a signed-in admin or instructor (the Video queue page in Studio).
 *
 * Fails closed: if WORKER_API_KEY isn't set, only staff sessions get in.
 */
export async function isWorkerAuthorized(request: Request): Promise<boolean> {
  const secret = process.env.WORKER_API_KEY?.trim();
  const header = request.headers.get("x-worker-key")?.trim() || "";
  if (secret && header) {
    const a = Buffer.from(header);
    const b = Buffer.from(secret);
    if (a.length === b.length && timingSafeEqual(a, b)) return true;
  }
  const user = await getCurrentUser();
  return Boolean(user?.isStaff);
}
