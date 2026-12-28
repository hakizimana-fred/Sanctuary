import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { SECTION_LABELS, VOICES } from "../../../shared/pulpit";
import { complete } from "../../ai-runtime";
import * as rt from "../../ai-runtime/runtime";
import { getAllSettings, openDatabase } from "../../database";
import { saveFile } from "../../filesystem";
import { emit, rpc } from "../../rpc";
import { hymnById, hymnOut, registerHymnRpc, seedHymns } from "./hymns";
import { registerSermonRpc, setSectionHook } from "./sermon";
import { audioDir, audioHash, mediaUrl, renderSample, renderSection, ttsStatus, stopTts } from "./tts";

const db = () => openDatabase();
const id = z.object({ id: z.number().int() });

interface SecRow { id: number; sermon_id: number; idx: number; kind: string; heading: string; body: string; scripture_ref: string | null; hymn_id: number | null; target_words: number }
interface SermonRow { id: number; kind: string; title: string; subject: string; central_message: string; delivery: string; voice_id: string; speed: number; target_minutes: number; word_count: number; duration_sec: number; status: string; progress: string; key_lessons: string; reflection_questions: string; validation: string; research: string; model: string | null; created_at: string }

// ---------------------------------------------------------------- audio queue (serial, priority-aware, never blocks the UI)
interface Task { sermonId: number; sectionId: number; force: boolean }
const queue: Task[] = [];
let running = false;
const state = new Map<number, { total: number; done: number }>();

function needsSpeech(sec: SecRow): { kind: string; body: string } | null {
  if (sec.kind === "hymn") {
    const h = sec.hymn_id ? hymnById(sec.hymn_id) : null;
    if (!h || h.audioUrl || h.hasTune) return null; // a recording or the bundled organ tune plays as-is
    return { kind: "hymn", body: `${h.title}${h.author ? `, by ${h.author}` : ""}.\n\n${h.lyrics.replace(/\n(?!\n)/g, " ")}` }; // fallback: spoken reading of the hymn text
  }
  return sec.body.trim() ? { kind: sec.kind, body: sec.body } : null;
}

async function pump(): Promise<void> {
  if (running) return;
  running = true;
  try {
    for (let t = queue.shift(); t; t = queue.shift()) {
      const sec = db().prepare("SELECT * FROM sermon_section WHERE id = ?").get(t.sectionId) as SecRow | undefined;
      const s = db().prepare("SELECT voice_id, speed FROM sermon WHERE id = ?").get(t.sermonId) as { voice_id: string; speed: number } | undefined;
      const prog = state.get(t.sermonId) ?? { total: 1, done: 0 };
      if (!sec || !s) { prog.done++; continue; }
      const sp = needsSpeech(sec);
      if (!sp) { prog.done++; emit("pulpit:audio", { sermonId: t.sermonId, sectionId: sec.id, state: "skip", ...prog }); continue; }
      const hash = audioHash(s.voice_id, s.speed, sp.kind, sp.body);
      const have = db().prepare("SELECT hash, file FROM sermon_audio WHERE section_id = ?").get(sec.id) as { hash: string; file: string } | undefined;
      if (!t.force && have?.hash === hash && fs.existsSync(path.join(audioDir(), have.file))) { prog.done++; emit("pulpit:audio", { sermonId: t.sermonId, sectionId: sec.id, state: "ready", ...prog }); continue; }
      emit("pulpit:audio", { sermonId: t.sermonId, sectionId: sec.id, state: "rendering", ...prog });
      try {
        const cached = db().prepare("SELECT file, duration_ms, bytes FROM sermon_audio WHERE hash = ? AND voice_id = ? LIMIT 1").get(hash, s.voice_id) as { file: string; duration_ms: number; bytes: number } | undefined;
        const out = !t.force && cached && fs.existsSync(path.join(audioDir(), cached.file)) ? { file: cached.file, durationMs: cached.duration_ms, bytes: cached.bytes } : await renderSection(sp.kind, sp.body, s.voice_id, s.speed, hash);
        db().prepare("INSERT INTO sermon_audio (sermon_id, section_id, voice_id, speed, hash, file, duration_ms, bytes) VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(section_id) DO UPDATE SET voice_id=excluded.voice_id, speed=excluded.speed, hash=excluded.hash, file=excluded.file, duration_ms=excluded.duration_ms, bytes=excluded.bytes, created_at=datetime('now')")
          .run(t.sermonId, sec.id, s.voice_id, s.speed, hash, out.file, out.durationMs, out.bytes);
        prog.done++;
        updateDuration(t.sermonId);
        emit("pulpit:audio", { sermonId: t.sermonId, sectionId: sec.id, state: "ready", ...prog });
      } catch (e) {
        prog.done++;
        emit("pulpit:audio", { sermonId: t.sermonId, sectionId: sec.id, state: "error", error: e instanceof Error ? e.message : String(e), ...prog });
      }
    }
  } finally { running = false; }
}

/** Real duration once audio exists: rendered speech + hymn recordings (estimates fill any gaps). */
function updateDuration(sermonId: number): void {
  const secs = db().prepare("SELECT s.id, s.kind, s.body, s.hymn_id, a.duration_ms FROM sermon_section s LEFT JOIN sermon_audio a ON a.section_id = s.id WHERE s.sermon_id = ?").all(sermonId) as { id: number; kind: string; body: string; hymn_id: number | null; duration_ms: number | null }[];
  const sp = (db().prepare("SELECT speed FROM sermon WHERE id = ?").get(sermonId) as { speed: number }).speed;
  let total = 0;
  for (const s of secs) {
    if (s.kind === "hymn") { const h = s.hymn_id ? hymnById(s.hymn_id) : null; total += h?.audioUrl && h.durationSec ? h.durationSec : s.duration_ms ? s.duration_ms / 1000 : 240; }
    else total += s.duration_ms ? s.duration_ms / 1000 : ((s.body.match(/\S+/g) ?? []).length / (150 * sp)) * 60;
  }
  db().prepare("UPDATE sermon SET duration_sec = ? WHERE id = ?").run(Math.round(total), sermonId);
}

function enqueue(sermonId: number, sectionId: number | null, force: boolean, front: boolean): void {
  const ids = sectionId ? [sectionId] : (db().prepare("SELECT id FROM sermon_section WHERE sermon_id = ? ORDER BY idx").all(sermonId) as { id: number }[]).map((r) => r.id);
  const fresh = ids.filter((sid) => !queue.some((q) => q.sectionId === sid)).map((sid) => ({ sermonId, sectionId: sid, force }));
  const p = state.get(sermonId);
  state.set(sermonId, { total: (p && p.done < p.total ? p.total : 0) + fresh.length, done: p && p.done < p.total ? p.done : 0 });
  if (front) queue.unshift(...fresh); else queue.push(...fresh);
  void pump();
}

// ---------------------------------------------------------------- reading sermons back
function sermonFull(sid: number) {
  const s = db().prepare("SELECT * FROM sermon WHERE id = ?").get(sid) as SermonRow | undefined;
  if (!s) throw new Error("Sermon not found");
  const secs = db().prepare("SELECT * FROM sermon_section WHERE sermon_id = ? ORDER BY idx").all(sid) as SecRow[];
  const audio = new Map((db().prepare("SELECT section_id, file, duration_ms, hash FROM sermon_audio WHERE sermon_id = ?").all(sid) as { section_id: number; file: string; duration_ms: number; hash: string }[]).map((a) => [a.section_id, a]));
  const sections = secs.map((x) => {
    const a = audio.get(x.id);
    const hymn = x.hymn_id ? hymnById(x.hymn_id) : null;
    const speech = needsSpeech(x);
    const fresh = a && speech ? a.hash === audioHash(s.voice_id, s.speed, speech.kind, speech.body) && fs.existsSync(path.join(audioDir(), a.file)) : false;
    return {
      id: x.id, idx: x.idx, kind: x.kind, label: SECTION_LABELS[x.kind as keyof typeof SECTION_LABELS] ?? x.kind, heading: x.heading, body: x.body, ref: x.scripture_ref, hymn,
      speechUrl: fresh && a ? mediaUrl(path.join("audio", a.file)) : null, speechMs: fresh && a ? a.duration_ms : 0, needsSpeech: !!speech,
    };
  });
  return {
    id: s.id, kind: s.kind, title: s.title, subject: s.subject, message: s.central_message, delivery: s.delivery, voice: VOICES.find((v) => v.id === s.voice_id) ?? VOICES[0], speed: s.speed,
    targetMinutes: s.target_minutes, wordCount: s.word_count, durationSec: s.duration_sec, status: s.status, progress: s.progress, createdAt: s.created_at, model: s.model,
    keyLessons: JSON.parse(s.key_lessons) as string[], questions: JSON.parse(s.reflection_questions) as string[], validation: JSON.parse(s.validation || "{}") as { verified?: string[]; removed?: string[]; unverifiedQuotes?: string[] },
    scripture: (db().prepare("SELECT ref FROM sermon_scripture WHERE sermon_id = ? ORDER BY id").all(sid) as { ref: string }[]).map((r) => r.ref),
    notes: db().prepare("SELECT id, section_id AS sectionId, kind, body, created_at AS at FROM sermon_note WHERE sermon_id = ? ORDER BY id").all(sid) as { id: number; sectionId: number | null; kind: string; body: string; at: string }[],
    sections,
  };
}

function transcript(sid: number): string {
  const s = sermonFull(sid);
  const lines = [`# ${s.title}`, "", `*${s.kind === "service" ? "AI-generated devotional service" : "AI-generated sermon"}. Not delivered by an ordained pastor. Prepared locally by ${s.model ?? "a local model"}; voice: ${s.voice.name}.*`, "", `**Subject:** ${s.subject}`, `**Central message:** ${s.message}`, `**Created:** ${s.createdAt}`, `**Length:** about ${Math.round(s.durationSec / 60)} minutes`, `**Scripture:** ${s.scripture.join("; ") || "-"}`, ""];
  for (const x of s.sections) {
    lines.push(`## ${x.kind === "hymn" ? "Hymn: " + x.heading : x.heading && x.heading !== x.label ? `${x.label}: ${x.heading}` : x.label}`, "", x.body.replace(/\[pause\]|\[beat\]/gi, "").trim(), "");
  }
  if (s.keyLessons.length) lines.push("## Key lessons", "", ...s.keyLessons.map((k) => `- ${k}`), "");
  if (s.questions.length) lines.push("## Questions for reflection", "", ...s.questions.map((k) => `- ${k}`), "");
  if (s.notes.length) lines.push("## My notes", "", ...s.notes.map((n) => `- ${n.kind === "bookmark" ? "(bookmark) " : ""}${n.body}`), "");
  return lines.join("\n");
}

// ---------------------------------------------------------------- recall: answers come only from archived sermon text
const WINDOWS: [RegExp, number, number][] = [[/\blast week\b/i, 5, 14], [/\byesterday\b/i, 0, 2], [/\btoday\b/i, 0, 1], [/\blast month\b/i, 20, 45], [/\bthis week\b/i, 0, 8], [/\brecent(ly)?\b/i, 0, 14]];
const RECALL_STOP = new Set("pastor message talk teach taught preach preached say speak spoke mention mentioned cover covered what did we the about discuss discussed sermon sermons last week yesterday today tell me was were say said does that this which with from have your you and for how when where who why into".split(" "));

async function recall(question: string) {
  const terms = [...new Set(question.toLowerCase().match(/[a-z]{3,}/g) ?? [])].filter((w) => !RECALL_STOP.has(w));
  const win = WINDOWS.find(([re]) => re.test(question));
  const all = db().prepare("SELECT id, title, subject, created_at FROM sermon WHERE status = 'ready' ORDER BY id DESC").all() as { id: number; title: string; subject: string; created_at: string }[];
  const scored: { sid: number; title: string; at: string; score: number; excerpts: { heading: string; text: string; s: number }[] }[] = [];
  for (const s of all) {
    const ageDays = (Date.now() - new Date(s.created_at.replace(" ", "T") + "Z").getTime()) / 86400000;
    const secs = db().prepare("SELECT heading, body, kind FROM sermon_section WHERE sermon_id = ? AND kind != 'hymn'").all(s.id) as { heading: string; body: string; kind: string }[];
    const excerpts = secs.map((x) => { const t = x.body.toLowerCase(); return { heading: x.heading, text: x.body, s: terms.reduce((a, w) => a + (t.split(w).length - 1), 0) }; }).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 3);
    const head = terms.filter((w) => `${s.title} ${s.subject}`.toLowerCase().includes(w)).length * 6;
    let score = head + excerpts.reduce((a, x) => a + x.s, 0);
    if (win && ageDays >= win[1] && ageDays <= win[2]) score += terms.length ? 4 : 10;
    if (score > 0) scored.push({ sid: s.id, title: s.title, at: s.created_at, score, excerpts });
  }
  scored.sort((a, b) => b.score - a.score);
  const top = scored.slice(0, 2);
  if (!top.length) return { answer: "I could not find a saved sermon that matches this question. Nothing has been invented; try a different keyword, or open the sermon list.", sources: [] as { id: number; title: string; at: string }[] };
  const ctx = top.map((t) => `SERMON "${t.title}" (saved ${t.at.slice(0, 10)}):\n` + (t.excerpts.length ? t.excerpts : (db().prepare("SELECT heading, body FROM sermon_section WHERE sermon_id = ? AND kind IN ('intro','teaching') ORDER BY idx LIMIT 2").all(t.sid) as { heading: string; body: string }[]).map((x) => ({ heading: x.heading, text: x.body, s: 0 }))).map((x) => `[${x.heading}] ${x.text.slice(0, 900)}`).join("\n")).join("\n\n");
  const st = await rt.status();
  if (!st.reachable) { try { await rt.start(); } catch { /* reported by complete() */ } }
  const answer = await complete("pastor", `Question about previously saved sermons: "${question}"\nAnswer using ONLY the sermon excerpts in the context. Name the sermon title and date. If the excerpts do not answer the question, say so plainly. Never add anything that is not in the excerpts. Keep it under 180 words.`, ctx);
  return { answer: answer.replace(/<think>[\s\S]*?<\/think>/g, "").trim(), sources: top.map((t) => ({ id: t.sid, title: t.title, at: t.at })) };
}

// ---------------------------------------------------------------- registration
export function registerPulpitRpc(): void {
  seedHymns();
  // A crash or quit mid-generation leaves 'writing' rows that no job owns.
  db().prepare("UPDATE sermon SET status = 'paused', progress = 'Interrupted. Resume to continue where it stopped.' WHERE status = 'writing'").run();
  registerHymnRpc();
  registerSermonRpc();
  setSectionHook((sermonId, sectionId) => enqueue(sermonId, sectionId, false, false));

  rpc("pulpit.status", z.undefined(), async () => {
    const [ai, tts] = await Promise.all([rt.status().catch(() => null), ttsStatus()]);
    const models = ai ? await rt.listModels().catch(() => []) : [];
    const bible = (db().prepare("SELECT COUNT(*) AS n FROM bible_verse v JOIN bible_translation t ON t.id = v.translation_id WHERE t.is_sample = 0").get() as { n: number }).n;
    return { ai: { backend: ai?.backend ?? null, reachable: !!ai?.reachable, model: getAllSettings().aiModel || models.find((m) => /qwen/i.test(m.name))?.name || models[0]?.name || "", modelCount: models.length }, tts, bibleVerses: bible };
  });
  rpc("pulpit.voices", z.undefined(), async () => (await ttsStatus()).voices);
  rpc("pulpit.voiceSample", z.object({ voice: z.string(), speed: z.number().min(0.7).max(1.4) }), async ({ voice, speed }) => { const r = await renderSample(voice, speed); return mediaUrl(path.join("audio", r.file)); });

  rpc("pulpit.sermons", z.object({ q: z.string().max(200).optional(), kind: z.enum(["sermon", "service"]).optional() }), ({ q, kind }) => {
    const where = ["1=1"], args: unknown[] = [];
    if (kind) { where.push("s.kind = ?"); args.push(kind); }
    if (q?.trim()) { where.push("(s.title LIKE ? OR s.subject LIKE ? OR EXISTS (SELECT 1 FROM sermon_section x WHERE x.sermon_id = s.id AND x.body LIKE ?) OR EXISTS (SELECT 1 FROM sermon_scripture r WHERE r.sermon_id = s.id AND r.ref LIKE ?) OR EXISTS (SELECT 1 FROM sermon_note n WHERE n.sermon_id = s.id AND n.body LIKE ?))"); const l = `%${q.trim()}%`; args.push(l, l, l, l, l); }
    return (db().prepare(`SELECT s.id, s.kind, s.title, s.subject, s.voice_id, s.duration_sec, s.word_count, s.status, s.progress, s.created_at,
      (SELECT COUNT(*) FROM sermon_audio a WHERE a.sermon_id = s.id) AS audioCount, (SELECT COUNT(*) FROM sermon_section x WHERE x.sermon_id = s.id AND x.kind != 'hymn') AS spokenCount,
      (SELECT group_concat(h.title, ', ') FROM sermon_hymn sh JOIN hymn h ON h.id = sh.hymn_id WHERE sh.sermon_id = s.id) AS hymns
      FROM sermon s WHERE ${where.join(" AND ")} ORDER BY s.id DESC LIMIT 300`).all(...args) as Record<string, unknown>[])
      .map((r) => ({ id: r.id as number, kind: r.kind as string, title: r.title as string, subject: r.subject as string, voice: (VOICES.find((v) => v.id === r.voice_id) ?? VOICES[0]).name, durationSec: r.duration_sec as number, wordCount: r.word_count as number, status: r.status as string, progress: r.progress as string, createdAt: r.created_at as string, audioReady: (r.audioCount as number) >= (r.spokenCount as number) && (r.spokenCount as number) > 0, hymns: (r.hymns as string) ?? "" }));
  });
  rpc("pulpit.sermon", id, ({ id: sid }) => sermonFull(sid));
  rpc("pulpit.sermon.delete", id, ({ id: sid }) => {
    const files = (db().prepare("SELECT file, hash FROM sermon_audio WHERE sermon_id = ?").all(sid) as { file: string; hash: string }[]);
    db().prepare("DELETE FROM sermon WHERE id = ?").run(sid);
    for (const f of files) if (!db().prepare("SELECT 1 FROM sermon_audio WHERE hash = ?").get(f.hash)) fs.rmSync(path.join(audioDir(), f.file), { force: true });
  });
  rpc("pulpit.sermon.export", id, async ({ id: sid }) => { const s = sermonFull(sid); return saveFile(`${s.title.replace(/[^\w -]+/g, "").trim() || "sermon"}.md`, "md", transcript(sid)); });
  rpc("pulpit.sermon.update", z.object({ id: z.number().int(), voice: z.string().optional(), speed: z.number().min(0.7).max(1.4).optional(), title: z.string().min(1).max(200).optional() }), (a) => {
    if (a.voice) db().prepare("UPDATE sermon SET voice_id = ? WHERE id = ?").run(a.voice, a.id);
    if (a.speed) db().prepare("UPDATE sermon SET speed = ? WHERE id = ?").run(a.speed, a.id);
    if (a.title) db().prepare("UPDATE sermon SET title = ? WHERE id = ?").run(a.title, a.id);
  });

  rpc("pulpit.audio.prepare", z.object({ sermonId: z.number().int(), sectionId: z.number().int().optional(), force: z.boolean().default(false), priority: z.boolean().default(false) }), ({ sermonId, sectionId, force, priority }) => enqueue(sermonId, sectionId ?? null, force, priority));
  rpc("pulpit.audio.clear", id, ({ id: sid }) => { for (let i = queue.length - 1; i >= 0; i--) if (queue[i].sermonId === sid) queue.splice(i, 1); });
  rpc("pulpit.audio.cacheSize", z.undefined(), () => { const fs_ = fs.readdirSync(audioDir()); return { files: fs_.length, bytes: fs_.reduce((a, f) => a + fs.statSync(path.join(audioDir(), f)).size, 0) }; });

  rpc("pulpit.note.add", z.object({ sermonId: z.number().int(), sectionId: z.number().int().nullable().default(null), kind: z.enum(["note", "bookmark"]).default("note"), body: z.string().max(10000).default("") }), (a) =>
    Number(db().prepare("INSERT INTO sermon_note (sermon_id, section_id, kind, body) VALUES (?,?,?,?)").run(a.sermonId, a.sectionId, a.kind, a.body).lastInsertRowid));
  rpc("pulpit.note.update", z.object({ id: z.number().int(), body: z.string().max(10000) }), ({ id: nid, body }) => { db().prepare("UPDATE sermon_note SET body = ? WHERE id = ?").run(body, nid); });
  rpc("pulpit.note.delete", id, ({ id: nid }) => { db().prepare("DELETE FROM sermon_note WHERE id = ?").run(nid); });

  rpc("pulpit.played", z.object({ sermonId: z.number().int(), seconds: z.number().int().min(0).max(86400) }), ({ sermonId, seconds }) => { db().prepare("INSERT INTO playback_history (kind, sermon_id, seconds) VALUES ('sermon', ?, ?)").run(sermonId, seconds); });
  rpc("pulpit.history", z.undefined(), () => db().prepare("SELECT p.id, p.kind, p.seconds, p.at, s.title AS sermon, h.title AS hymn FROM playback_history p LEFT JOIN sermon s ON s.id = p.sermon_id LEFT JOIN hymn h ON h.id = p.hymn_id ORDER BY p.id DESC LIMIT 40").all());
  rpc("pulpit.recall", z.object({ question: z.string().trim().min(3).max(500) }), ({ question }) => recall(question));

  rpc("pulpit.pref.get", z.undefined(), () => Object.fromEntries((db().prepare("SELECT key, value FROM audio_preference").all() as { key: string; value: string }[]).map((r) => [r.key, JSON.parse(r.value)])));
  rpc("pulpit.pref.set", z.object({ key: z.enum(["voice", "speed", "volume", "musicVolume", "fade", "mode", "delivery", "minutes", "genWps"]), value: z.union([z.string(), z.number(), z.boolean()]) }), ({ key, value }) => { db().prepare("INSERT INTO audio_preference (key, value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(key, JSON.stringify(value)); });
}

export { stopTts, hymnOut };
