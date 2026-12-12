import { createClient, type Client } from "@libsql/client";
import crypto from "crypto";
import type {
  Course,
  CourseModule,
  CourseSummary,
  GeneratedCoursePayload,
  Lesson,
  QuizQuestion,
  VideoScene,
  VideoStatus,
} from "./types";

let _client: Client | null = null;
let _initialized = false;

function getClient(): Client {
  if (!_client) {
    const rawUrl = process.env.TURSO_DATABASE_URL?.trim() || "file:./academy.db";
    // Prefer HTTPS transport over long-lived WebSockets so local dev / proxies don't drop connections
    const url = rawUrl.startsWith("libsql://")
      ? rawUrl.replace(/^libsql:\/\//, "https://")
      : rawUrl;
    const authToken = process.env.TURSO_AUTH_TOKEN?.trim() || undefined;
    _client = createClient({ url, authToken });
  }
  return _client;
}

async function initSchema(db: Client): Promise<void> {
  await db.executeMultiple(`
    CREATE TABLE IF NOT EXISTS courses (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      topic TEXT NOT NULL,
      description TEXT NOT NULL,
      level TEXT NOT NULL,
      estimated_hours REAL NOT NULL DEFAULT 2,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS modules (
      id TEXT PRIMARY KEY,
      course_id TEXT NOT NULL,
      title TEXT NOT NULL,
      summary TEXT NOT NULL,
      order_index INTEGER NOT NULL,
      FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS lessons (
      id TEXT PRIMARY KEY,
      module_id TEXT NOT NULL,
      course_id TEXT NOT NULL,
      title TEXT NOT NULL,
      order_index INTEGER NOT NULL,
      content_markdown TEXT NOT NULL,
      key_takeaways_json TEXT NOT NULL,
      code_example TEXT,
      code_language TEXT,
      quiz_json TEXT NOT NULL,
      video_storyboard_json TEXT NOT NULL,
      video_status TEXT NOT NULL DEFAULT 'pending',
      video_url TEXT,
      subtitle_url TEXT,
      video_model TEXT NOT NULL DEFAULT 'ltx-video',
      video_error TEXT,
      completed INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (module_id) REFERENCES modules(id) ON DELETE CASCADE,
      FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
    );
  `);

  // Backward-compatible migrations for institutional compliance & portrait video columns
  const extraCols = [
    "ALTER TABLE lessons ADD COLUMN portrait_video_url TEXT",
    "ALTER TABLE lessons ADD COLUMN transcript_text TEXT",
    "ALTER TABLE lessons ADD COLUMN licenses_json TEXT",
    "ALTER TABLE lessons ADD COLUMN qa_report_json TEXT",
    "ALTER TABLE lessons ADD COLUMN sme_review_json TEXT",
    // Drafts stay out of the public catalog until published from the Studio
    "ALTER TABLE courses ADD COLUMN published INTEGER NOT NULL DEFAULT 1",
  ];
  for (const sql of extraCols) {
    try {
      await db.execute(sql);
    } catch {
      // Column already exists
    }
  }

  // Each learner's progress, keyed by their Supabase user id.
  await db.execute(`
    CREATE TABLE IF NOT EXISTS lesson_progress (
      user_id TEXT NOT NULL,
      lesson_id TEXT NOT NULL,
      course_id TEXT NOT NULL,
      completed_at TEXT NOT NULL,
      PRIMARY KEY (user_id, lesson_id)
    )
  `);
  await db.execute(
    "CREATE INDEX IF NOT EXISTS idx_lesson_progress_user_course ON lesson_progress (user_id, course_id)"
  );

  // Who has used the academy (name/email copied from their Supabase account
  // so instructors and admins can see learner names in dashboards).
  await db.execute(`
    CREATE TABLE IF NOT EXISTS learners (
      user_id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      first_seen_at TEXT NOT NULL,
      last_seen_at TEXT NOT NULL
    )
  `);
}

export async function ensureDb(): Promise<Client> {
  let db = getClient();
  if (_initialized) return db;

  try {
    await initSchema(db);
  } catch (err) {
    // Retry once on transient network/DNS hiccup before falling back in local dev
    try {
      await new Promise((r) => setTimeout(r, 800));
      await initSchema(db);
    } catch (retryErr) {
      if (process.env.NODE_ENV !== "production" && process.env.TURSO_DATABASE_URL) {
        console.warn(
          "[db] Turso Cloud unreachable in dev (fetch failed); falling back to local ./academy.db:",
          retryErr
        );
        _client = createClient({ url: "file:./academy.db" });
        db = _client;
        await initSchema(db);
      } else {
        throw err;
      }
    }
  }

  _initialized = true;

  // Seed one starter course if empty so the platform is immediately explorable
  const existing = await db.execute("SELECT COUNT(*) as cnt FROM courses");
  const count = Number(existing.rows[0]?.cnt ?? 0);
  if (count === 0) {
    await seedStarterCourse();
  }

  return db;
}

function makeSlug(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 48);
  const suffix = crypto.randomBytes(3).toString("hex");
  return `${base || "course"}-${suffix}`;
}

export async function saveGeneratedCourse(
  topic: string,
  level: string,
  videoModel: string,
  payload: GeneratedCoursePayload
): Promise<Course> {
  const db = await ensureDb();
  const courseId = crypto.randomUUID();
  const slug = makeSlug(payload.title);
  const createdAt = new Date().toISOString();

  await db.execute({
    sql: `INSERT INTO courses (id, slug, title, topic, description, level, estimated_hours, created_at, published)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)`,
    args: [
      courseId,
      slug,
      payload.title,
      topic,
      payload.description,
      level,
      payload.estimatedHours || 2,
      createdAt,
    ],
  });

  for (let mIdx = 0; mIdx < payload.modules.length; mIdx++) {
    const mod = payload.modules[mIdx];
    const moduleId = crypto.randomUUID();
    await db.execute({
      sql: `INSERT INTO modules (id, course_id, title, summary, order_index)
            VALUES (?, ?, ?, ?, ?)`,
      args: [moduleId, courseId, mod.title, mod.summary, mIdx],
    });

    for (let lIdx = 0; lIdx < mod.lessons.length; lIdx++) {
      const lesson = mod.lessons[lIdx];
      const lessonId = crypto.randomUUID();
      await db.execute({
        sql: `INSERT INTO lessons (
                id, module_id, course_id, title, order_index,
                content_markdown, key_takeaways_json, code_example, code_language,
                quiz_json, video_storyboard_json, video_status, video_model, completed
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, 0)`,
        args: [
          lessonId,
          moduleId,
          courseId,
          lesson.title,
          lIdx,
          lesson.contentMarkdown,
          JSON.stringify(lesson.keyTakeaways || []),
          lesson.codeExample ?? null,
          lesson.codeLanguage ?? null,
          JSON.stringify(lesson.quiz || []),
          JSON.stringify(lesson.videoStoryboard || []),
          videoModel || "ltx-video",
        ],
      });
    }
  }

  const created = await getCourseById(courseId);
  if (!created) throw new Error("Failed to load newly created course");
  return created;
}

export interface RoadmapOutlinePayload {
  title: string;
  description: string;
  estimatedHours: number;
  modules: {
    title: string;
    summary: string;
    lessonTitles: string[];
  }[];
}

export async function saveCourseRoadmap(
  topic: string,
  level: string,
  videoModel: string,
  payload: RoadmapOutlinePayload
): Promise<Course> {
  const db = await ensureDb();
  const courseId = crypto.randomUUID();
  const slug = makeSlug(payload.title);
  const createdAt = new Date().toISOString();

  await db.execute({
    sql: `INSERT INTO courses (id, slug, title, topic, description, level, estimated_hours, created_at, published)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)`,
    args: [
      courseId,
      slug,
      payload.title,
      topic,
      payload.description,
      level,
      payload.estimatedHours || Math.max(2, payload.modules.length * 1.5),
      createdAt,
    ],
  });

  for (let mIdx = 0; mIdx < payload.modules.length; mIdx++) {
    const mod = payload.modules[mIdx];
    const moduleId = crypto.randomUUID();
    await db.execute({
      sql: `INSERT INTO modules (id, course_id, title, summary, order_index)
            VALUES (?, ?, ?, ?, ?)`,
      args: [moduleId, courseId, mod.title, mod.summary, mIdx],
    });

    for (let lIdx = 0; lIdx < mod.lessonTitles.length; lIdx++) {
      const lessonTitle = mod.lessonTitles[lIdx];
      const lessonId = crypto.randomUUID();
      await db.execute({
        sql: `INSERT INTO lessons (
                id, module_id, course_id, title, order_index,
                content_markdown, key_takeaways_json, code_example, code_language,
                quiz_json, video_storyboard_json, video_status, video_model, completed
              ) VALUES (?, ?, ?, ?, ?, '', '[]', NULL, NULL, '[]', '[]', 'pending', ?, 0)`,
        args: [
          lessonId,
          moduleId,
          courseId,
          lessonTitle,
          lIdx,
          videoModel || "okike-v5-female",
        ],
      });
    }
  }

  const created = await getCourseById(courseId);
  if (!created) throw new Error("Failed to load newly created roadmap");
  return created;
}

export async function getModuleContext(moduleId: string): Promise<{
  moduleId: string;
  moduleTitle: string;
  moduleSummary: string;
  courseId: string;
  courseTitle: string;
  topic: string;
  level: string;
  lessons: Lesson[];
} | null> {
  const db = await ensureDb();
  const mRes = await db.execute({
    sql: `SELECT m.*, c.title AS course_title, c.topic, c.level
          FROM modules m
          JOIN courses c ON c.id = m.course_id
          WHERE m.id = ? LIMIT 1`,
    args: [moduleId],
  });
  if (mRes.rows.length === 0) return null;
  const row = mRes.rows[0];
  const lRes = await db.execute({
    sql: "SELECT * FROM lessons WHERE module_id = ? ORDER BY order_index ASC",
    args: [moduleId],
  });

  return {
    moduleId: String(row.id),
    moduleTitle: String(row.title),
    moduleSummary: String(row.summary),
    courseId: String(row.course_id),
    courseTitle: String(row.course_title),
    topic: String(row.topic),
    level: String(row.level),
    lessons: lRes.rows.map((r) => mapLessonRow(r as Record<string, unknown>)),
  };
}

export async function populateModuleLessons(
  existingLessons: Lesson[],
  generatedLessons: GeneratedCoursePayload["modules"][number]["lessons"],
  autoQueueVideos: boolean
): Promise<void> {
  const db = await ensureDb();
  for (let i = 0; i < existingLessons.length; i++) {
    const target = existingLessons[i];
    const gen = generatedLessons[i];
    if (!gen) continue;

    await db.execute({
      sql: `UPDATE lessons
            SET title = ?,
                content_markdown = ?,
                key_takeaways_json = ?,
                code_example = ?,
                code_language = ?,
                quiz_json = ?,
                video_storyboard_json = ?,
                video_status = CASE
                  WHEN video_status = 'ready' THEN 'ready'
                  WHEN ? = 1 THEN 'queued'
                  ELSE 'pending'
                END,
                video_error = NULL
            WHERE id = ?`,
      args: [
        gen.title || target.title,
        gen.contentMarkdown,
        JSON.stringify(gen.keyTakeaways || []),
        gen.codeExample ?? null,
        gen.codeLanguage ?? null,
        JSON.stringify(gen.quiz || []),
        JSON.stringify(gen.videoStoryboard || []),
        autoQueueVideos ? 1 : 0,
        target.id,
      ],
    });
  }
}

export async function listCourses(
  options: { includeDrafts?: boolean; userId?: string | null } = {}
): Promise<CourseSummary[]> {
  const db = await ensureDb();
  const where = options.includeDrafts ? "" : "WHERE c.published = 1";
  const res = await db.execute({
    args: [options.userId ?? ""],
    sql: `
    SELECT
      c.*,
      (SELECT COUNT(*) FROM modules m WHERE m.course_id = c.id) AS module_count,
      (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id) AS lesson_count,
      (SELECT COUNT(*) FROM lesson_progress p WHERE p.course_id = c.id AND p.user_id = ?) AS completed_lessons,
      (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id AND l.video_status = 'ready') AS ready_videos,
      (SELECT l.video_url FROM lessons l JOIN modules m ON m.id = l.module_id
         WHERE l.course_id = c.id AND l.video_url IS NOT NULL
         ORDER BY m.order_index ASC, l.order_index ASC LIMIT 1) AS cover_video_url
    FROM courses c
    ${where}
    ORDER BY c.published DESC, c.created_at DESC
  `,
  });

  return res.rows.map((row) => ({
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    topic: String(row.topic),
    description: String(row.description),
    level: String(row.level),
    estimatedHours: Number(row.estimated_hours),
    createdAt: String(row.created_at),
    published: Number(row.published ?? 1) === 1,
    moduleCount: Number(row.module_count),
    lessonCount: Number(row.lesson_count),
    completedLessons: Number(row.completed_lessons),
    readyVideos: Number(row.ready_videos),
    coverVideoUrl: row.cover_video_url ? String(row.cover_video_url) : null,
  }));
}

export async function setCoursePublished(
  courseId: string,
  published: boolean
): Promise<boolean> {
  const db = await ensureDb();
  const res = await db.execute({
    sql: "UPDATE courses SET published = ? WHERE id = ?",
    args: [published ? 1 : 0, courseId],
  });
  return res.rowsAffected > 0;
}

function mapLessonRow(row: Record<string, unknown>): Lesson {
  return {
    id: String(row.id),
    moduleId: String(row.module_id),
    courseId: String(row.course_id),
    title: String(row.title),
    orderIndex: Number(row.order_index),
    contentMarkdown: String(row.content_markdown),
    keyTakeaways: JSON.parse(String(row.key_takeaways_json || "[]")) as string[],
    codeExample: row.code_example ? String(row.code_example) : null,
    codeLanguage: row.code_language ? String(row.code_language) : null,
    quiz: JSON.parse(String(row.quiz_json || "[]")) as QuizQuestion[],
    videoStoryboard: JSON.parse(
      String(row.video_storyboard_json || "[]")
    ) as VideoScene[],
    videoStatus: String(row.video_status || "pending") as VideoStatus,
    videoUrl: row.video_url ? String(row.video_url) : null,
    portraitVideoUrl: row.portrait_video_url ? String(row.portrait_video_url) : null,
    subtitleUrl: row.subtitle_url ? String(row.subtitle_url) : null,
    transcriptText: row.transcript_text ? String(row.transcript_text) : null,
    licenses: row.licenses_json ? JSON.parse(String(row.licenses_json)) : [],
    qaReport: row.qa_report_json ? JSON.parse(String(row.qa_report_json)) : null,
    smeReview: row.sme_review_json ? JSON.parse(String(row.sme_review_json)) : null,
    videoModel: String(row.video_model || "ltx-video"),
    videoError: row.video_error ? String(row.video_error) : null,
    completed: Number(row.completed) === 1,
  };
}

export async function getCourseById(
  courseId: string,
  userId?: string | null
): Promise<Course | null> {
  const db = await ensureDb();
  const cRes = await db.execute({
    sql: "SELECT * FROM courses WHERE id = ? OR slug = ? LIMIT 1",
    args: [courseId, courseId],
  });
  if (cRes.rows.length === 0) return null;
  const cRow = cRes.rows[0];
  const actualId = String(cRow.id);

  const mRes = await db.execute({
    sql: "SELECT * FROM modules WHERE course_id = ? ORDER BY order_index ASC",
    args: [actualId],
  });
  const lRes = await db.execute({
    sql: "SELECT * FROM lessons WHERE course_id = ? ORDER BY order_index ASC",
    args: [actualId],
  });

  // Completion is per learner; signed-out callers see nothing completed.
  const doneIds = new Set<string>();
  if (userId) {
    const pRes = await db.execute({
      sql: "SELECT lesson_id FROM lesson_progress WHERE user_id = ? AND course_id = ?",
      args: [userId, actualId],
    });
    for (const r of pRes.rows) doneIds.add(String(r.lesson_id));
  }

  const lessonsByModule = new Map<string, Lesson[]>();
  for (const row of lRes.rows) {
    const lesson = mapLessonRow(row as Record<string, unknown>);
    lesson.completed = doneIds.has(lesson.id);
    const list = lessonsByModule.get(lesson.moduleId) || [];
    list.push(lesson);
    lessonsByModule.set(lesson.moduleId, list);
  }

  const modules: CourseModule[] = mRes.rows.map((row) => ({
    id: String(row.id),
    courseId: String(row.course_id),
    title: String(row.title),
    summary: String(row.summary),
    orderIndex: Number(row.order_index),
    lessons: lessonsByModule.get(String(row.id)) || [],
  }));

  return {
    id: actualId,
    slug: String(cRow.slug),
    title: String(cRow.title),
    topic: String(cRow.topic),
    description: String(cRow.description),
    level: String(cRow.level),
    estimatedHours: Number(cRow.estimated_hours),
    createdAt: String(cRow.created_at),
    published: Number(cRow.published ?? 1) === 1,
    modules,
  };
}

export async function deleteCourse(courseId: string): Promise<void> {
  const db = await ensureDb();
  await db.execute({ sql: "DELETE FROM lesson_progress WHERE course_id = ?", args: [courseId] });
  await db.execute({ sql: "DELETE FROM lessons WHERE course_id = ?", args: [courseId] });
  await db.execute({ sql: "DELETE FROM modules WHERE course_id = ?", args: [courseId] });
  await db.execute({ sql: "DELETE FROM courses WHERE id = ?", args: [courseId] });
}

export async function getLessonById(lessonId: string): Promise<Lesson | null> {
  const db = await ensureDb();
  const res = await db.execute({
    sql: "SELECT * FROM lessons WHERE id = ? LIMIT 1",
    args: [lessonId],
  });
  if (res.rows.length === 0) return null;
  return mapLessonRow(res.rows[0] as Record<string, unknown>);
}

export async function updateLesson(
  lessonId: string,
  patch: Partial<{
    completed: boolean;
    videoStatus: VideoStatus;
    videoUrl: string | null;
    portraitVideoUrl: string | null;
    subtitleUrl: string | null;
    transcriptText: string | null;
    licenses: unknown[];
    qaReport: unknown | null;
    smeReview: unknown | null;
    videoModel: string;
    videoError: string | null;
    videoStoryboard: VideoScene[];
  }>
): Promise<Lesson | null> {
  const db = await ensureDb();
  const fields: string[] = [];
  const args: (string | number | null)[] = [];

  if (patch.completed !== undefined) {
    fields.push("completed = ?");
    args.push(patch.completed ? 1 : 0);
  }
  if (patch.videoStatus !== undefined) {
    fields.push("video_status = ?");
    args.push(patch.videoStatus);
  }
  if (patch.videoUrl !== undefined) {
    fields.push("video_url = ?");
    args.push(patch.videoUrl);
  }
  if (patch.portraitVideoUrl !== undefined) {
    fields.push("portrait_video_url = ?");
    args.push(patch.portraitVideoUrl);
  }
  if (patch.subtitleUrl !== undefined) {
    fields.push("subtitle_url = ?");
    args.push(patch.subtitleUrl);
  }
  if (patch.transcriptText !== undefined) {
    fields.push("transcript_text = ?");
    args.push(patch.transcriptText);
  }
  if (patch.licenses !== undefined) {
    fields.push("licenses_json = ?");
    args.push(JSON.stringify(patch.licenses));
  }
  if (patch.qaReport !== undefined) {
    fields.push("qa_report_json = ?");
    args.push(patch.qaReport ? JSON.stringify(patch.qaReport) : null);
  }
  if (patch.smeReview !== undefined) {
    fields.push("sme_review_json = ?");
    args.push(patch.smeReview ? JSON.stringify(patch.smeReview) : null);
  }
  if (patch.videoModel !== undefined) {
    fields.push("video_model = ?");
    args.push(patch.videoModel);
  }
  if (patch.videoError !== undefined) {
    fields.push("video_error = ?");
    args.push(patch.videoError);
  }
  if (patch.videoStoryboard !== undefined) {
    fields.push("video_storyboard_json = ?");
    args.push(JSON.stringify(patch.videoStoryboard));
  }

  if (fields.length > 0) {
    args.push(lessonId);
    await db.execute({
      sql: `UPDATE lessons SET ${fields.join(", ")} WHERE id = ?`,
      args,
    });
  }

  return getLessonById(lessonId);
}

export async function queueCourseVideos(
  courseId: string,
  videoModel?: string
): Promise<number> {
  const db = await ensureDb();
  const res = await db.execute({
    sql: videoModel
      ? `UPDATE lessons SET video_status = 'queued', video_model = ?, video_error = NULL
         WHERE course_id = ? AND video_status IN ('pending', 'failed')`
      : `UPDATE lessons SET video_status = 'queued', video_error = NULL
         WHERE course_id = ? AND video_status IN ('pending', 'failed')`,
    args: videoModel ? [videoModel, courseId] : [courseId],
  });
  return res.rowsAffected;
}

export interface VideoJobItem {
  lessonId: string;
  courseId: string;
  courseTitle: string;
  moduleTitle: string;
  lessonTitle: string;
  videoStatus: VideoStatus;
  videoModel: string;
  videoUrl: string | null;
  videoError: string | null;
  videoStoryboard: VideoScene[];
}

export async function listVideoJobs(onlyQueued = false): Promise<VideoJobItem[]> {
  const db = await ensureDb();
  const where = onlyQueued ? "WHERE l.video_status = 'queued'" : "";
  const res = await db.execute(`
    SELECT
      l.id AS lesson_id,
      l.course_id,
      c.title AS course_title,
      m.title AS module_title,
      l.title AS lesson_title,
      l.video_status,
      l.video_model,
      l.video_url,
      l.video_error,
      l.video_storyboard_json
    FROM lessons l
    JOIN modules m ON m.id = l.module_id
    JOIN courses c ON c.id = l.course_id
    ${where}
    ORDER BY c.created_at DESC, m.order_index ASC, l.order_index ASC
  `);

  return res.rows.map((row) => ({
    lessonId: String(row.lesson_id),
    courseId: String(row.course_id),
    courseTitle: String(row.course_title),
    moduleTitle: String(row.module_title),
    lessonTitle: String(row.lesson_title),
    videoStatus: String(row.video_status) as VideoStatus,
    videoModel: String(row.video_model || "ltx-video"),
    videoUrl: row.video_url ? String(row.video_url) : null,
    videoError: row.video_error ? String(row.video_error) : null,
    videoStoryboard: JSON.parse(
      String(row.video_storyboard_json || "[]")
    ) as VideoScene[],
  }));
}

async function seedStarterCourse(): Promise<void> {
  const starter: GeneratedCoursePayload = {
    title: "Modern HTML & Web Foundations",
    description:
      "Learn how the web works from scratch—build semantic web pages, style layouts, and add interactivity step by step.",
    estimatedHours: 3,
    modules: [
      {
        title: "Module 1: How the Web Works",
        summary: "Understand browsers, HTML documents, and semantic structure.",
        lessons: [
          {
            title: "Introduction to HTML Documents",
            contentMarkdown: `## What is HTML?

**HTML (HyperText Markup Language)** is the standard language used to structure content on the web. Every website you visit—from search engines to learning platforms—starts with an HTML document.

### Anatomy of an HTML Element

An HTML element consists of an **opening tag**, **content**, and a **closing tag**:

- \`<h1>\` defines a top-level heading
- \`<p>\` defines a paragraph of text
- \`<a href="...">\` creates a clickable hyperlink

> **Tip:** Always start your file with \`<!DOCTYPE html>\` so modern browsers render your page in standards mode.`,
            keyTakeaways: [
              "HTML defines the structure and meaning of web page content.",
              "Elements wrap content with opening and closing tags.",
              "Semantic tags improve accessibility and search engine ranking.",
            ],
            codeExample: `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>My First Page</title>
  </head>
  <body style="font-family: sans-serif; padding: 20px;">
    <h1 style="color: #04AA6D;">Hello, Academy!</h1>
    <p>This is a live interactive HTML example.</p>
    <button onclick="alert('You clicked the button!')" style="padding: 8px 16px; background: #04AA6D; color: white; border: none; border-radius: 6px; cursor: pointer;">
      Try Clicking Me
    </button>
  </body>
</html>`,
            codeLanguage: "html",
            quiz: [
              {
                question: "What does HTML stand for?",
                options: [
                  "HyperText Markup Language",
                  "High Transfer Machine Language",
                  "Hyperlink Text Styling Language",
                  "Home Tool Markup Language",
                ],
                correctIndex: 0,
                explanation:
                  "HTML stands for HyperText Markup Language, the standard markup language for web pages.",
              },
              {
                question: "Which tag is used for the most important heading?",
                options: ["<head>", "<heading>", "<h1>", "<title>"],
                correctIndex: 2,
                explanation:
                  "<h1> represents the primary top-level heading inside the document body.",
              },
            ],
            videoStoryboard: [
              {
                sceneNumber: 1,
                narration:
                  "Welcome to Modern HTML! Every website on earth starts with HTML, the blueprint that tells your browser what to display.",
                visualPrompt:
                  "Cinematic 4k motion graphics of glowing wireframe web pages assembling in a dark modern studio, clean emerald green light accents, smooth camera pan, crisp lighting",
                durationSec: 6,
              },
              {
                sceneNumber: 2,
                narration:
                  "Think of HTML elements like labeled building blocks: headings, paragraphs, images, and buttons nested cleanly inside each other.",
                visualPrompt:
                  "Minimalist 3D translucent glass building blocks snapping together smoothly on a clean white desk, soft studio shadows, educational documentary style, high clarity",
                durationSec: 6,
              },
              {
                sceneNumber: 3,
                narration:
                  "Once you master semantic HTML tags, your sites immediately become faster, more accessible, and ready for CSS styling.",
                visualPrompt:
                  "Close-up of a sleek laptop screen glowing softly on a wooden desk in a sunlit study, warm bokeh background, inspiring educational vibe, smooth slow zoom",
                durationSec: 6,
              },
            ],
          },
          {
            title: "Semantic Layout Elements",
            contentMarkdown: `## Why Semantic HTML Matters

Instead of wrapping everything in generic \`<div>\` containers, modern HTML5 provides **semantic landmarks** that describe the role of each section:

- \`<header>\`: Top navigation or hero banner
- \`<nav>\`: Primary navigation links
- \`<main>\`: Core unique content of the page
- \`<article>\`: Self-contained content like a lesson or blog post
- \`<footer>\`: Copyright, links, and metadata

### Accessibility Benefit

Screen readers and search engines rely on semantic tags to jump directly to the main content without guessing.`,
            keyTakeaways: [
              "Use <header>, <nav>, <main>, <article>, and <footer> instead of generic divs.",
              "Semantic HTML makes pages easier for screen readers and search engines to understand.",
              "Keep only one <main> element per page.",
            ],
            codeExample: `<header style="background:#1e293b; color:white; padding:12px 16px; border-radius:8px;">
  <strong>My Academy</strong>
</header>
<main style="padding:16px; font-family:sans-serif;">
  <article>
    <h2 style="color:#04AA6D;">Semantic Layouts</h2>
    <p>Semantic tags give clear meaning to your page structure.</p>
  </article>
</main>`,
            codeLanguage: "html",
            quiz: [
              {
                question: "Which element represents the primary unique content of a page?",
                options: ["<section>", "<main>", "<div>", "<aside>"],
                correctIndex: 1,
                explanation:
                  "The <main> landmark identifies the dominant content of the <body>.",
              },
            ],
            videoStoryboard: [
              {
                sceneNumber: 1,
                narration:
                  "A well-built webpage is organized like a magazine: a clear header at the top, navigation on the side, and main content front and center.",
                visualPrompt:
                  "Overhead shot of clean architectural blueprint grid paper with crisp geometric zones lighting up in emerald green, studio lighting, steady slow camera glide",
                durationSec: 6,
              },
              {
                sceneNumber: 2,
                narration:
                  "Using semantic tags like header, nav, and main helps both human readers and assistive technologies navigate effortlessly.",
                visualPrompt:
                  "Modern minimalist workspace with dual monitors displaying clean structured UI layouts, soft natural window light, cinematic depth of field",
                durationSec: 6,
              },
            ],
          },
        ],
      },
      {
        title: "Module 2: Styling & Visual Polish",
        summary: "Bring web pages to life with CSS colors, spacing, and Flexbox.",
        lessons: [
          {
            title: "The CSS Box Model & Flexbox",
            contentMarkdown: `## Mastering Layout with Flexbox

Every HTML element is a rectangular box made of **content**, **padding**, **border**, and **margin**.

### Flex Containers

Adding \`display: flex\` to a parent container unlocks effortless alignment:

- \`justify-content\`: Aligns items along the main axis (horizontally by default)
- \`align-items\`: Aligns items along the cross axis (vertically by default)
- \`gap\`: Adds clean spacing between child elements without messy margins`,
            keyTakeaways: [
              "Every element follows the Box Model: content, padding, border, and margin.",
              "Flexbox simplifies responsive alignment with justify-content, align-items, and gap.",
            ],
            codeExample: `<div style="display:flex; gap:12px; justify-content:center; align-items:center; padding:24px; background:#f1f5f9; border-radius:10px; font-family:sans-serif;">
  <div style="background:#04AA6D; color:white; padding:16px 24px; border-radius:8px;">Box 1</div>
  <div style="background:#0f172a; color:white; padding:16px 24px; border-radius:8px;">Box 2</div>
  <div style="background:#0284c7; color:white; padding:16px 24px; border-radius:8px;">Box 3</div>
</div>`,
            codeLanguage: "html",
            quiz: [
              {
                question: "Which CSS property controls spacing between flex items?",
                options: ["spacing", "gap", "inner-margin", "flex-space"],
                correctIndex: 1,
                explanation:
                  "The CSS gap property cleanly sets the gutter between flex or grid items.",
              },
            ],
            videoStoryboard: [
              {
                sceneNumber: 1,
                narration:
                  "CSS transforms raw structure into engaging design. Every element lives inside a box with padding, borders, and margins.",
                visualPrompt:
                  "Vibrant 3D motion graphic of colorful layered cards floating and aligning neatly into a balanced horizontal row on a clean light background, crisp studio lighting",
                durationSec: 6,
              },
              {
                sceneNumber: 2,
                narration:
                  "With Flexbox, a single line of CSS aligns cards, navigation bars, and buttons smoothly across phones, tablets, and desktops.",
                visualPrompt:
                  "Sleek tablet, laptop, and smartphone resting on a clean desk showing harmonious responsive green-and-white web interfaces, gentle camera orbit",
                durationSec: 6,
              },
            ],
          },
        ],
      },
    ],
  };

  await saveGeneratedCourse(
    "Modern HTML & Web Foundations",
    "Beginner",
    "ltx-video",
    starter
  );
}

/** Marks a lesson done (or not done) for one learner. */
export async function setLessonProgress(
  userId: string,
  lessonId: string,
  completed: boolean
): Promise<boolean> {
  const db = await ensureDb();
  const lRes = await db.execute({
    sql: "SELECT course_id FROM lessons WHERE id = ? LIMIT 1",
    args: [lessonId],
  });
  if (lRes.rows.length === 0) return false;
  if (completed) {
    await db.execute({
      sql: `INSERT INTO lesson_progress (user_id, lesson_id, course_id, completed_at)
            VALUES (?, ?, ?, ?)
            ON CONFLICT (user_id, lesson_id) DO NOTHING`,
      args: [userId, lessonId, String(lRes.rows[0].course_id), new Date().toISOString()],
    });
  } else {
    await db.execute({
      sql: "DELETE FROM lesson_progress WHERE user_id = ? AND lesson_id = ?",
      args: [userId, lessonId],
    });
  }
  return true;
}

// ---------------------------------------------------------------------------
// Dashboards
// ---------------------------------------------------------------------------

/** Records (or refreshes) a learner's name, email and last visit. */
export async function touchLearner(user: {
  id: string;
  name: string;
  email: string;
}): Promise<void> {
  const db = await ensureDb();
  const now = new Date().toISOString();
  await db.execute({
    sql: `INSERT INTO learners (user_id, name, email, first_seen_at, last_seen_at)
          VALUES (?, ?, ?, ?, ?)
          ON CONFLICT (user_id) DO UPDATE SET
            name = excluded.name, email = excluded.email, last_seen_at = excluded.last_seen_at`,
    args: [user.id, user.name, user.email, now, now],
  });
}

export interface MyCourseProgress {
  courseId: string;
  title: string;
  level: string;
  lessonCount: number;
  completedLessons: number;
  lastActivityAt: string | null;
  coverVideoUrl: string | null;
  /** First unfinished lesson, in course order. */
  nextLesson: { id: string; title: string; moduleTitle: string } | null;
}

/** A student's courses: every published course they've started. */
export async function getMyLearning(userId: string): Promise<MyCourseProgress[]> {
  const db = await ensureDb();
  const res = await db.execute({
    sql: `
      SELECT c.id, c.title, c.level,
        (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id) AS lesson_count,
        COUNT(p.lesson_id) AS completed_lessons,
        MAX(p.completed_at) AS last_activity,
        (SELECT l.video_url FROM lessons l JOIN modules m ON m.id = l.module_id
           WHERE l.course_id = c.id AND l.video_url IS NOT NULL
           ORDER BY m.order_index, l.order_index LIMIT 1) AS cover_video_url,
        (SELECT l.id || '|' || l.title || '|' || m.title FROM lessons l JOIN modules m ON m.id = l.module_id
           WHERE l.course_id = c.id
             AND NOT EXISTS (SELECT 1 FROM lesson_progress x WHERE x.user_id = ? AND x.lesson_id = l.id)
           ORDER BY m.order_index, l.order_index LIMIT 1) AS next_lesson
      FROM courses c
      JOIN lesson_progress p ON p.course_id = c.id AND p.user_id = ?
      WHERE c.published = 1
      GROUP BY c.id
      ORDER BY last_activity DESC`,
    args: [userId, userId],
  });
  return res.rows.map((r) => {
    const [id, title, moduleTitle] = r.next_lesson
      ? String(r.next_lesson).split("|")
      : [];
    return {
      courseId: String(r.id),
      title: String(r.title),
      level: String(r.level),
      lessonCount: Number(r.lesson_count),
      completedLessons: Number(r.completed_lessons),
      lastActivityAt: r.last_activity ? String(r.last_activity) : null,
      coverVideoUrl: r.cover_video_url ? String(r.cover_video_url) : null,
      nextLesson: id ? { id, title, moduleTitle } : null,
    };
  });
}

export interface CourseTeachingStats {
  courseId: string;
  title: string;
  published: boolean;
  lessonCount: number;
  readyVideos: number;
  learnersStarted: number;
  learnersFinished: number;
  /** Average share of lessons completed among learners who started (0-100). */
  averageProgress: number;
}

/** Per-course learner numbers for the instructor and admin dashboards. */
export async function getCourseTeachingStats(): Promise<CourseTeachingStats[]> {
  const db = await ensureDb();
  const res = await db.execute(`
    SELECT c.id, c.title, c.published,
      (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id) AS lesson_count,
      (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id AND l.video_status = 'ready') AS ready_videos,
      (SELECT COUNT(DISTINCT p.user_id) FROM lesson_progress p WHERE p.course_id = c.id) AS started,
      (SELECT COUNT(*) FROM (
          SELECT p.user_id, COUNT(*) AS n FROM lesson_progress p
          WHERE p.course_id = c.id GROUP BY p.user_id) t
        WHERE t.n >= (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id)) AS finished,
      (SELECT COUNT(*) FROM lesson_progress p WHERE p.course_id = c.id) AS completions
    FROM courses c
    ORDER BY c.published DESC, c.created_at DESC
  `);
  return res.rows.map((r) => {
    const lessons = Number(r.lesson_count);
    const started = Number(r.started);
    const completions = Number(r.completions);
    return {
      courseId: String(r.id),
      title: String(r.title),
      published: Number(r.published) === 1,
      lessonCount: lessons,
      readyVideos: Number(r.ready_videos),
      learnersStarted: started,
      learnersFinished: lessons > 0 ? Number(r.finished) : 0,
      averageProgress:
        started > 0 && lessons > 0
          ? Math.round((completions / (started * lessons)) * 100)
          : 0,
    };
  });
}

export interface LearnerRow {
  userId: string;
  name: string;
  email: string;
  coursesStarted: number;
  lessonsCompleted: number;
  lastActiveAt: string;
}

/** Everyone who has opened the academy, most recently active first. */
export async function listLearners(limit = 200): Promise<LearnerRow[]> {
  const db = await ensureDb();
  const res = await db.execute({
    sql: `
      SELECT u.user_id, u.name, u.email, u.last_seen_at,
        (SELECT COUNT(DISTINCT p.course_id) FROM lesson_progress p WHERE p.user_id = u.user_id) AS courses_started,
        (SELECT COUNT(*) FROM lesson_progress p WHERE p.user_id = u.user_id) AS lessons_completed,
        (SELECT MAX(p.completed_at) FROM lesson_progress p WHERE p.user_id = u.user_id) AS last_completed
      FROM learners u
      ORDER BY MAX(u.last_seen_at, COALESCE(last_completed, '')) DESC
      LIMIT ?`,
    args: [limit],
  });
  return res.rows.map((r) => ({
    userId: String(r.user_id),
    name: String(r.name),
    email: String(r.email),
    coursesStarted: Number(r.courses_started),
    lessonsCompleted: Number(r.lessons_completed),
    lastActiveAt: [String(r.last_seen_at), r.last_completed ? String(r.last_completed) : ""]
      .sort()
      .pop() as string,
  }));
}

export interface SiteTotals {
  courses: number;
  publishedCourses: number;
  lessons: number;
  readyVideos: number;
  learners: number;
  activeLearners7d: number;
  lessonsCompleted: number;
}

export async function getSiteTotals(): Promise<SiteTotals> {
  const db = await ensureDb();
  const weekAgo = new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString();
  const res = await db.execute({
    sql: `SELECT
      (SELECT COUNT(*) FROM courses) AS courses,
      (SELECT COUNT(*) FROM courses WHERE published = 1) AS published,
      (SELECT COUNT(*) FROM lessons) AS lessons,
      (SELECT COUNT(*) FROM lessons WHERE video_status = 'ready') AS ready,
      (SELECT COUNT(*) FROM learners) AS learners,
      (SELECT COUNT(*) FROM learners WHERE last_seen_at >= ?) AS active7,
      (SELECT COUNT(*) FROM lesson_progress) AS completed`,
    args: [weekAgo],
  });
  const r = res.rows[0];
  return {
    courses: Number(r.courses),
    publishedCourses: Number(r.published),
    lessons: Number(r.lessons),
    readyVideos: Number(r.ready),
    learners: Number(r.learners),
    activeLearners7d: Number(r.active7),
    lessonsCompleted: Number(r.completed),
  };
}
