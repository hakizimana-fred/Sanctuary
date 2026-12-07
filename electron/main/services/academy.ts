import fs from "node:fs";
import { z } from "zod";
import { complete } from "../ai-runtime";
import { openDatabase } from "../database";
import { pickFiles } from "../filesystem";
import { rpc } from "../rpc";
import { logPractice } from "./practice";

const db = () => openDatabase();

export const courseFileSchema = z.object({
  slug: z.string().min(3),
  sample: z.boolean().default(false),
  source: z.string().min(1, "Record the source/author of the material"),
  license: z.string().min(1, "Record the licence of the material"),
  overview: z.string().default(""),
  objectives: z.array(z.string()).default([]),
  lessons: z.array(z.object({
    title: z.string(), body: z.string(), scriptureRefs: z.array(z.string()).default([]),
    historicalContext: z.string().optional(), academicNotes: z.string().optional(), sources: z.string().optional(),
  })).default([]),
  quizzes: z.array(z.object({
    title: z.string(), kind: z.enum(["quiz", "exam"]).default("quiz"), lessonIndex: z.number().int().optional(),
    questions: z.array(z.object({ prompt: z.string(), choices: z.array(z.string()).min(2), answerIndex: z.number().int(), explanation: z.string().optional() })),
  })).default([]),
  flashcards: z.array(z.object({ front: z.string(), back: z.string() })).default([]),
  assignments: z.array(z.object({ title: z.string(), prompt: z.string() })).default([]),
});

const questionsSchema = z.object({ questions: z.array(z.object({ prompt: z.string(), choices: z.array(z.string()).length(4), answerIndex: z.number().int().min(0).max(3), explanation: z.string().optional() })).min(1) });
const cardsSchema = z.object({ cards: z.array(z.object({ front: z.string(), back: z.string() })).min(1) });

const extractJson = (s: string): unknown => {
  const m = s.match(/\{[\s\S]*\}/);
  if (!m) throw new Error("The model did not return JSON. Try again or use a larger model.");
  return JSON.parse(m[0]);
};

export function importCourse(raw: string, bundledHash: string | null = null): number {
  const c = courseFileSchema.parse(JSON.parse(raw));
  c.quizzes.forEach((q) => q.questions.forEach((x) => { if (x.answerIndex < 0 || x.answerIndex >= x.choices.length) throw new Error(`Quiz "${q.title}": answerIndex out of range`); }));
  const d = db();
  const course = d.prepare("SELECT id FROM course WHERE slug = ?").get(c.slug) as { id: number } | undefined;
  if (!course) throw new Error(`No course with slug "${c.slug}". Slugs look like "biblical-studies/introduction-to-the-bible".`);
  d.transaction(() => {
    d.prepare("UPDATE course SET overview = ?, objectives = ?, status = 'imported', is_sample = ?, source = ?, license = ?, imported_at = datetime('now'), bundled_hash = ? WHERE id = ?")
      .run(c.overview, JSON.stringify(c.objectives), c.sample ? 1 : 0, c.source, c.license, bundledHash, course.id);
    d.prepare("DELETE FROM lesson WHERE course_id = ?").run(course.id);
    d.prepare("DELETE FROM quiz WHERE course_id = ? AND origin = 'imported'").run(course.id);
    d.prepare("DELETE FROM flashcard WHERE course_id = ? AND origin = 'imported'").run(course.id);
    d.prepare("DELETE FROM assignment WHERE course_id = ?").run(course.id);
    c.lessons.forEach((l, i) => d.prepare("INSERT INTO lesson (course_id, idx, title, body_md, scripture_refs, historical_context, academic_notes, sources) VALUES (?,?,?,?,?,?,?,?)")
      .run(course.id, i, l.title, l.body, JSON.stringify(l.scriptureRefs), l.historicalContext ?? null, l.academicNotes ?? null, l.sources ?? null));
    for (const q of c.quizzes) {
      const qid = Number(d.prepare("INSERT INTO quiz (course_id, lesson_idx, kind, title) VALUES (?,?,?,?)").run(course.id, q.lessonIndex ?? null, q.kind, q.title).lastInsertRowid);
      for (const x of q.questions) d.prepare("INSERT INTO quiz_question (quiz_id, prompt, choices, answer_idx, explanation) VALUES (?,?,?,?,?)").run(qid, x.prompt, JSON.stringify(x.choices), x.answerIndex, x.explanation ?? null);
    }
    for (const f of c.flashcards) d.prepare("INSERT INTO flashcard (course_id, front, back) VALUES (?,?,?)").run(course.id, f.front, f.back);
    for (const a of c.assignments) d.prepare("INSERT INTO assignment (course_id, title, prompt) VALUES (?,?,?)").run(course.id, a.title, a.prompt);
  })();
  return course.id;
}

function saveQuiz(courseId: number, lessonIdx: number, title: string, questions: z.infer<typeof questionsSchema>["questions"]) {
  const d = db();
  return d.transaction(() => {
    const qid = Number(d.prepare("INSERT INTO quiz (course_id, lesson_idx, kind, title, origin) VALUES (?,?, 'quiz', ?, 'ai')").run(courseId, lessonIdx, title).lastInsertRowid);
    for (const x of questions) d.prepare("INSERT INTO quiz_question (quiz_id, prompt, choices, answer_idx, explanation) VALUES (?,?,?,?,?)").run(qid, x.prompt, JSON.stringify(x.choices), x.answerIndex, x.explanation ?? null);
    return qid;
  })();
}

const lessonText = (courseId: number, idx: number) => {
  const l = db().prepare("SELECT title, body_md FROM lesson WHERE course_id = ? AND idx = ?").get(courseId, idx) as { title: string; body_md: string } | undefined;
  if (!l) throw new Error("Lesson not found");
  return l;
};

export function registerAcademyRpc(): void {
  rpc("academy.tree", z.undefined(), () => {
    const depts = db().prepare("SELECT id, slug, name FROM department ORDER BY ord").all() as { id: number; slug: string; name: string }[];
    return depts.map((d) => ({
      ...d,
      courses: db().prepare(`SELECT c.id, c.title, c.status, c.is_sample AS isSample,
        (SELECT COUNT(*) FROM lesson l WHERE l.course_id = c.id) AS lessons,
        (SELECT COUNT(*) FROM lesson_progress p WHERE p.course_id = c.id) AS completed FROM course c WHERE c.department_id = ? ORDER BY c.ord`).all(d.id),
    }));
  });

  rpc("academy.course", z.object({ id: z.number().int() }), ({ id }) => {
    const c = db().prepare("SELECT id, slug, title, overview, objectives, status, is_sample AS isSample, source, license FROM course WHERE id = ?").get(id) as Record<string, unknown> | undefined;
    if (!c) throw new Error("Course not found");
    return {
      ...c, objectives: JSON.parse(c.objectives as string),
      lessons: db().prepare("SELECT l.idx, l.title, EXISTS(SELECT 1 FROM lesson_progress p WHERE p.course_id = l.course_id AND p.lesson_idx = l.idx) AS done FROM lesson l WHERE l.course_id = ? ORDER BY l.idx").all(id),
      quizzes: db().prepare("SELECT q.id, q.title, q.kind, q.origin, q.lesson_idx AS lessonIdx, (SELECT COUNT(*) FROM quiz_question WHERE quiz_id = q.id) AS n, (SELECT MAX(score * 100 / total) FROM quiz_attempt a WHERE a.quiz_id = q.id) AS best FROM quiz q WHERE q.course_id = ? ORDER BY q.kind DESC, q.id").all(id),
      assignments: db().prepare("SELECT id, title, prompt, response_md AS response, done FROM assignment WHERE course_id = ?").all(id),
      dueCards: (db().prepare("SELECT COUNT(*) AS n FROM flashcard WHERE course_id = ? AND due_at <= date('now')").get(id) as { n: number }).n,
      totalCards: (db().prepare("SELECT COUNT(*) AS n FROM flashcard WHERE course_id = ?").get(id) as { n: number }).n,
      note: (db().prepare("SELECT body FROM course_note WHERE course_id = ?").get(id) as { body: string } | undefined)?.body ?? "",
    };
  });

  rpc("academy.lesson", z.object({ courseId: z.number().int(), idx: z.number().int() }), ({ courseId, idx }) => {
    const l = db().prepare("SELECT idx, title, body_md AS body, scripture_refs AS refs, historical_context AS historicalContext, academic_notes AS academicNotes, sources FROM lesson WHERE course_id = ? AND idx = ?").get(courseId, idx) as (Record<string, unknown> & { refs: string }) | undefined;
    if (!l) throw new Error("Lesson not found");
    return { ...l, refs: JSON.parse(l.refs) as string[] };
  });

  rpc("academy.import", z.undefined(), async () => {
    const [f] = await pickFiles("Import course content (.json)", ["json"]);
    return f ? importCourse(fs.readFileSync(f, "utf8")) : null;
  });
  rpc("academy.completeLesson", z.object({ courseId: z.number().int(), idx: z.number().int(), done: z.boolean() }), ({ courseId, idx, done }) => {
    if (done) {
      const r = db().prepare("INSERT OR IGNORE INTO lesson_progress (course_id, lesson_idx) VALUES (?, ?)").run(courseId, idx);
      if (r.changes) logPractice("learning", 0, `course ${courseId} lesson ${idx + 1}`);
    } else db().prepare("DELETE FROM lesson_progress WHERE course_id = ? AND lesson_idx = ?").run(courseId, idx);
  });
  rpc("academy.note", z.object({ courseId: z.number().int(), body: z.string().max(100000) }), ({ courseId, body }) => {
    db().prepare("INSERT INTO course_note (course_id, body) VALUES (?, ?) ON CONFLICT(course_id) DO UPDATE SET body = excluded.body, updated_at = datetime('now')").run(courseId, body);
  });

  rpc("quiz.get", z.object({ id: z.number().int() }), ({ id }) => ({
    quiz: db().prepare("SELECT id, title, kind, origin, course_id AS courseId FROM quiz WHERE id = ?").get(id),
    questions: (db().prepare("SELECT id, prompt, choices, answer_idx AS answerIdx, explanation FROM quiz_question WHERE quiz_id = ?").all(id) as { choices: string }[]).map((q) => ({ ...q, choices: JSON.parse(q.choices) as string[] })),
    attempts: db().prepare("SELECT score, total, taken_at AS takenAt FROM quiz_attempt WHERE quiz_id = ? ORDER BY id DESC LIMIT 10").all(id),
  }));
  rpc("quiz.submit", z.object({ quizId: z.number().int(), score: z.number().int(), total: z.number().int().min(1) }), ({ quizId, score, total }) => {
    db().prepare("INSERT INTO quiz_attempt (quiz_id, score, total) VALUES (?,?,?)").run(quizId, score, total);
    logPractice("learning", 0, `quiz ${quizId}`);
  });
  rpc("quiz.delete", z.object({ id: z.number().int() }), ({ id }) => { db().prepare("DELETE FROM quiz WHERE id = ? AND origin = 'ai'").run(id); });

  rpc("quiz.generate", z.object({ courseId: z.number().int(), lessonIdx: z.number().int(), count: z.number().int().min(3).max(10).default(5) }), async ({ courseId, lessonIdx, count }) => {
    const l = lessonText(courseId, lessonIdx);
    const out = await complete("examiner", `Write ${count} multiple-choice questions (exactly 4 choices each) testing understanding of the lesson in the context. Use ONLY facts stated in the lesson text. Respond with JSON: {"questions":[{"prompt":"","choices":["","","",""],"answerIndex":0,"explanation":""}]}`, `Lesson: ${l.title}\n\n${l.body_md}`, true);
    const parsed = questionsSchema.parse(extractJson(out));
    return saveQuiz(courseId, lessonIdx, `${l.title} — AI-generated quiz`, parsed.questions);
  });
  rpc("flashcards.generate", z.object({ courseId: z.number().int(), lessonIdx: z.number().int() }), async ({ courseId, lessonIdx }) => {
    const l = lessonText(courseId, lessonIdx);
    const out = await complete("examiner", `Write 6 concise flashcards from the lesson in the context, using ONLY facts stated there. Respond with JSON: {"cards":[{"front":"","back":""}]}`, `Lesson: ${l.title}\n\n${l.body_md}`, true);
    const parsed = cardsSchema.parse(extractJson(out));
    const ins = db().prepare("INSERT INTO flashcard (course_id, front, back, origin) VALUES (?,?,?, 'ai')");
    db().transaction(() => parsed.cards.forEach((c) => ins.run(courseId, c.front, c.back)))();
    return parsed.cards.length;
  });

  rpc("flashcards.due", z.object({ courseId: z.number().int().optional() }), ({ courseId }) =>
    db().prepare(`SELECT id, course_id AS courseId, front, back, origin FROM flashcard WHERE due_at <= date('now') ${courseId ? "AND course_id = ?" : ""} ORDER BY due_at LIMIT 50`).all(...(courseId ? [courseId] : [])));
  rpc("flashcards.review", z.object({ id: z.number().int(), grade: z.number().int().min(0).max(3) }), ({ id, grade }) => {
    const c = db().prepare("SELECT ease, interval_days AS iv, reps FROM flashcard WHERE id = ?").get(id) as { ease: number; iv: number; reps: number };
    let { ease, iv, reps } = c;
    if (grade === 0) { iv = 0; reps = 0; ease = Math.max(1.3, ease - 0.2); }
    else {
      iv = grade === 1 ? Math.max(1, Math.round(iv * 1.2)) : reps === 0 ? 1 : reps === 1 ? 3 : Math.round(iv * ease * (grade === 3 ? 1.3 : 1));
      if (grade === 3) ease += 0.15;
      reps += 1;
    }
    db().prepare("UPDATE flashcard SET ease = ?, interval_days = ?, reps = ?, due_at = date('now', ? || ' days') WHERE id = ?").run(ease, iv, reps, String(iv), id);
  });

  rpc("assignment.save", z.object({ id: z.number().int(), response: z.string().max(100000), done: z.boolean() }), ({ id, response, done }) => {
    db().prepare("UPDATE assignment SET response_md = ?, done = ? WHERE id = ?").run(response, done ? 1 : 0, id);
  });

  rpc("academy.recent", z.undefined(), () => db().prepare(`SELECT c.id, c.title, MAX(p.completed_at) AS at, (SELECT COUNT(*) FROM lesson l WHERE l.course_id = c.id) AS lessons,
    (SELECT COUNT(*) FROM lesson_progress q WHERE q.course_id = c.id) AS completed FROM course c JOIN lesson_progress p ON p.course_id = c.id GROUP BY c.id ORDER BY at DESC LIMIT 3`).all());
}
