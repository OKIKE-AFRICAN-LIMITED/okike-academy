// Adds lesson notes, key takeaways, a glossary, a practice task and a class quiz
// to the Cybersecurity Fundamentals course, from data/cyber_learning.json.
//
// Only lesson text, takeaways and quizzes change: videos and students' progress
// are left alone, so it is safe to run again after editing the JSON.
// import-cyber-course.mjs runs this automatically at the end.
//
// Usage: node --env-file=.env.local scripts/apply-cyber-learning.mjs

import { createClient } from "@libsql/client";
import { readFile } from "fs/promises";

const COURSE_ID = "course-cybersecurity-fundamentals";
const pad = (n) => String(n).padStart(2, "0");

const learning = JSON.parse(await readFile("data/cyber_learning.json", "utf-8"));
const manifest = JSON.parse(await readFile("data/cyber_course.json", "utf-8"));

const rawUrl = process.env.TURSO_DATABASE_URL?.trim();
if (!rawUrl) throw new Error("TURSO_DATABASE_URL is missing");
const db = createClient({
  url: rawUrl.replace(/^libsql:\/\//, "https://"),
  authToken: process.env.TURSO_AUTH_TOKEN?.trim() || undefined,
});

const cell = (s) => s.replace(/\|/g, "\\|");

let updated = 0;
for (const cls of manifest.classes) {
  const notes = learning.classes.find((c) => c.class === cls.class);
  if (!notes) throw new Error(`No learning notes for class ${cls.class}`);
  const lastOrder = Math.max(...cls.segments.map((s) => s.order));

  for (const seg of cls.segments) {
    const id = `${COURSE_ID}-class-${pad(cls.class)}-seg-${pad(seg.order)}`;
    const lesson = notes.lessons[String(seg.order)];
    if (!lesson) throw new Error(`No notes for class ${cls.class} lesson ${seg.order}`);

    const row = (await db.execute({ sql: "SELECT content_markdown FROM lessons WHERE id = ?", args: [id] })).rows[0];
    if (!row) throw new Error(`Lesson ${id} not found; run import-cyber-course.mjs first`);
    const current = String(row.content_markdown || "");

    // Keep the "## Topic" heading + "Part X of Y" line and the transcript; rebuild the rest.
    const head = (current.match(/^## [^\n]*\n\nPart [^\n]*\n/) || [""])[0].trimEnd();
    const tIdx = current.indexOf("### Transcript");
    const transcript = tIdx >= 0 ? current.slice(tIdx).trim() : "";

    const isLast = seg.order === lastOrder;
    const parts = [head, lesson.summary];
    if (isLast) {
      parts.push(`### Class ${cls.class} in summary\n\n${notes.summary}`);
      parts.push(
        "### Glossary\n\n| Term | Meaning |\n| --- | --- |\n" +
          notes.glossary.map(([t, d]) => `| **${cell(t)}** | ${cell(d)} |`).join("\n")
      );
      parts.push(`### Practice task\n\n${notes.practice}`);
      parts.push("Check what you've learned in the **Quiz** tab above.");
    }
    if (transcript) parts.push(transcript);
    const content = parts.filter(Boolean).join("\n\n");

    await db.execute({
      sql: "UPDATE lessons SET content_markdown = ?, key_takeaways_json = ?, quiz_json = ? WHERE id = ?",
      args: [content, JSON.stringify(lesson.takeaways), JSON.stringify(isLast ? notes.quiz : []), id],
    });
    updated++;
  }
}

console.log(`Learning content applied to ${updated} lessons.`);
