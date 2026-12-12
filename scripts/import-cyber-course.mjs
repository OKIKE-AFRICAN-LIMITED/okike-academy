// Imports the Higgsfield cybersecurity course into the platform.
//
// 1. Copies each lesson clip from Higgsfield straight into Cloudinary
//    (Cloudinary fetches the URL itself, so no video data passes through this machine).
// 2. Writes the course into the database, one module per class and one lesson per
//    segment, in the order recorded in data/cyber_course.json.
//
// Safe to re-run: clips already in Cloudinary are reused, and the course is rebuilt
// under a fixed id.
//
// Usage: node --env-file=.env.local scripts/import-cyber-course.mjs [--skip-upload]

import { createClient } from "@libsql/client";
import crypto from "crypto";
import { readFile, writeFile } from "fs/promises";

const COURSE_ID = "course-cybersecurity-fundamentals";
const COURSE_SLUG = "cybersecurity-fundamentals";
const FOLDER = "okike-academy/cybersecurity";
const MANIFEST = "data/cyber_course.json";
const PROMPTS = "data/cyber_prompts.json";
const skipUpload = process.argv.includes("--skip-upload");

const course = JSON.parse(await readFile(MANIFEST, "utf-8"));
const prompts = Object.fromEntries(
  JSON.parse(await readFile(PROMPTS, "utf-8")).map((p) => [p.id, p.prompt])
);

const pad = (n) => String(n).padStart(2, "0");

// ---------- Cloudinary ----------
async function copyToCloudinary(sourceUrl, publicId) {
  const cloud = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const key = process.env.CLOUDINARY_API_KEY?.trim();
  const secret = process.env.CLOUDINARY_API_SECRET?.trim();
  if (!cloud || !key || !secret) throw new Error("CLOUDINARY_* env vars are missing");

  const timestamp = Math.floor(Date.now() / 1000).toString();
  const params = { folder: FOLDER, overwrite: "false", public_id: publicId, timestamp };
  const toSign = Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join("&");
  const signature = crypto.createHash("sha1").update(toSign + secret).digest("hex");

  const form = new FormData();
  form.append("file", sourceUrl);
  for (const [k, v] of Object.entries(params)) form.append(k, v);
  form.append("api_key", key);
  form.append("signature", signature);

  for (let attempt = 1; attempt <= 3; attempt++) {
    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/video/upload`, {
      method: "POST",
      body: form,
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.secure_url) return data;
    if (attempt === 3) {
      throw new Error(`Cloudinary upload failed for ${publicId}: ${data.error?.message || res.status}`);
    }
    await new Promise((r) => setTimeout(r, 2000 * attempt));
  }
}

// ---------- Transcript from the prompt's dialogue ----------
function transcriptFrom(prompt) {
  if (!prompt) return [];
  const lines = [];
  const re = /(Chizitaram|Chukwuofor)\b[^:"]{0,80}:\s*"([^"]+)"/g;
  let m;
  while ((m = re.exec(prompt))) {
    // Prompts spell the name phonetically for the voice model; show the real name.
    const text = m[2].trim().replace(/Oh-KEE-keh/g, "Okike");
    lines.push({ speaker: m[1], text });
  }
  return lines;
}

const titleCase = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// ---------- 1. Copy clips ----------
if (!skipUpload) {
  let done = 0;
  const total = course.classes.reduce((n, c) => n + c.segments.length, 0);
  for (const cls of course.classes) {
    for (const seg of cls.segments) {
      const publicId = `class-${pad(cls.class)}-seg-${pad(seg.order)}`;
      const r = await copyToCloudinary(seg.sourceUrl, publicId);
      seg.cloudinaryPublicId = r.public_id;
      seg.cloudinaryUrl = r.secure_url;
      seg.durationSec = r.duration ?? null;
      seg.width = r.width ?? null;
      seg.height = r.height ?? null;
      done++;
      console.log(`[${done}/${total}] class ${cls.class} seg ${seg.order} -> ${r.public_id} (${r.width}x${r.height}, ${Math.round(r.duration || 0)}s)`);
    }
  }
  await writeFile(MANIFEST, JSON.stringify(course, null, 1));
  console.log("Saved Cloudinary URLs to", MANIFEST);
}

// ---------- 2. Write the course ----------
const rawUrl = process.env.TURSO_DATABASE_URL?.trim() || "file:./academy.db";
const db = createClient({
  url: rawUrl.replace(/^libsql:\/\//, "https://"),
  authToken: process.env.TURSO_AUTH_TOKEN?.trim() || undefined,
});

await db.execute({ sql: "DELETE FROM lessons WHERE course_id = ?", args: [COURSE_ID] });
await db.execute({ sql: "DELETE FROM modules WHERE course_id = ?", args: [COURSE_ID] });
await db.execute({ sql: "DELETE FROM courses WHERE id = ?", args: [COURSE_ID] });

await db.execute({
  sql: `INSERT INTO courses (id, slug, title, topic, description, level, estimated_hours, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  args: [
    COURSE_ID,
    COURSE_SLUG,
    "Cybersecurity Fundamentals",
    "Cybersecurity",
    "Learn cybersecurity from the ground up with Chizitaram and Chukwuofor: core principles, risk, threat actors, malware, social engineering, networking and IP addressing.",
    "Beginner",
    // Real running time of all clips, in hours
    course.classes.flatMap((c) => c.segments).reduce((sum, s) => sum + (s.durationSec || 30), 0) / 3600,
    new Date().toISOString(),
  ],
});

let lessonCount = 0;
for (const cls of course.classes) {
  const moduleId = `${COURSE_ID}-class-${pad(cls.class)}`;
  const summary =
    cls.segments.map((s) => titleCase(s.topic)).join(" · ") +
    (cls.complete ? "" : ` · (more parts coming: ${cls.segmentsFound} of ${cls.segmentsPlanned} ready)`);
  await db.execute({
    sql: `INSERT INTO modules (id, course_id, title, summary, order_index) VALUES (?, ?, ?, ?, ?)`,
    args: [moduleId, COURSE_ID, `Class ${cls.class}: ${cls.title}`, summary, cls.class - 1],
  });

  for (const seg of cls.segments) {
    if (!seg.cloudinaryUrl) throw new Error(`No Cloudinary URL for class ${cls.class} seg ${seg.order}; run without --skip-upload`);
    const topic = seg.topic === "intro" ? "Introduction" : titleCase(seg.topic);
    const lines = transcriptFrom(prompts[seg.id]);
    const transcriptText = lines.map((l) => `${l.speaker}: ${l.text}`).join("\n");
    const content =
      `## ${topic}\n\n` +
      `Part ${seg.order} of ${cls.segmentsPlanned} in Class ${cls.class}: ${cls.title}.\n\n` +
      (lines.length
        ? `### Transcript\n\n` + lines.map((l) => `**${l.speaker}:** ${l.text}`).join("\n\n")
        : "");

    await db.execute({
      sql: `INSERT INTO lessons (
              id, module_id, course_id, title, order_index,
              content_markdown, key_takeaways_json, code_example, code_language,
              quiz_json, video_storyboard_json, video_status, video_url, subtitle_url,
              video_model, completed, transcript_text
            ) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, NULL, '[]', '[]', 'ready', ?, NULL, 'higgsfield', 0, ?)`,
      args: [
        `${moduleId}-seg-${pad(seg.order)}`,
        moduleId,
        COURSE_ID,
        `${seg.order}. ${topic}`,
        seg.order - 1,
        content,
        "[]",
        seg.cloudinaryUrl,
        transcriptText || null,
      ],
    });
    lessonCount++;
  }
}

console.log(`Course written: ${course.classes.length} classes, ${lessonCount} lessons -> /courses/${COURSE_ID}`);

// Lesson notes, takeaways and quizzes live in data/cyber_learning.json.
await import("./apply-cyber-learning.mjs");

