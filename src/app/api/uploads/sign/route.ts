import crypto from "crypto";
import { NextResponse } from "next/server";
import { requireStaffApi } from "@/lib/auth";

/**
 * Signs a direct browser-to-Cloudinary upload, so large lesson videos never
 * pass through this server (hosting limits request bodies to a few MB).
 * Body: { kind: "video" | "image" }.
 */
export async function POST(request: Request) {
  const auth = await requireStaffApi();
  if (auth instanceof NextResponse) return auth;

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  if (!cloudName || !apiKey || !apiSecret) {
    return NextResponse.json(
      { error: "Uploads need Cloudinary set up (CLOUDINARY_* settings). Paste a video link instead." },
      { status: 400 }
    );
  }

  const body = await request.json().catch(() => ({}));
  const kind = body.kind === "image" ? "image" : "video";
  const folder = kind === "image" ? "okike-academy/covers" : "okike-academy/lessons";
  const publicId = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const signature = crypto
    .createHash("sha1")
    .update(`folder=${folder}&public_id=${publicId}&timestamp=${timestamp}${apiSecret}`)
    .digest("hex");

  return NextResponse.json({
    uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName}/${kind}/upload`,
    fields: { api_key: apiKey, timestamp, folder, public_id: publicId, signature },
  });
}
