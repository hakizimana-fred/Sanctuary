import { z } from "zod";
import { BOOKS, formatRef, parseRef, type Ref } from "../../../shared/bible";
import {
  DELIVERY_STYLES, SECTION_LABELS, SPEECH_WPM, TOPICS, countWords, estimateSeconds, servicePlan, sermonPlan,
  type SectionKind, type SectionSpec, type SermonConfig, type SermonTopic,
} from "../../../shared/pulpit";
import { complete } from "../../ai-runtime";
import * as rt from "../../ai-runtime/runtime";
import { getAllSettings, openDatabase } from "../../database";
import { emit, rpc } from "../../rpc";
import { retrieve } from "../library";
import { versesForRef } from "../scripture";
import { hymnById, suggestHymns } from "./hymns";

const db = () => openDatabase();
class Cancelled extends Error { constructor() { super("Cancelled"); } }
interface JobCtl { cancel: boolean; ac?: AbortController; id?: number; live?: string; lastEmit?: number }
const jobs = new Map<number, JobCtl>();
export interface JobState { sermonId: number; kind: string; title: string; stage: string; message: string; pct: number; startedAt: number; sections: { label: string; done: boolean }[]; words: number; targetWords: number; writeStartedAt?: number }
export const jobStates = new Map<number, JobState>();
/** Called for every section as soon as it is written, so speech can be rendered while later sections are still being written. */
let sectionHook: ((sermonId: number, sectionId: number) => void) | null = null;
export const setSectionHook = (fn: typeof sectionHook) => { sectionHook = fn; };

// ---------------------------------------------------------------- Bible access (local, offline)
function translationId(): number {
  const want = getAllSettings().defaultTranslation;
  if (want && db().prepare("SELECT 1 FROM bible_translation WHERE id = ?").get(want)) return want;
  const r = db().prepare("SELECT id FROM bible_translation WHERE is_sample = 0 ORDER BY id LIMIT 1").get() as { id: number } | undefined;
  if (!r) throw new Error("No Bible translation is installed. Import one in the Scripture Terminal first.");
  return r.id;
}
const passageText = (r: Ref, maxVerses = 40) => versesForRef(translationId(), r).slice(0, maxVerses).map((v) => v.text.replace(/\s+/g, " ").trim()).join(" ");
/** Resolves a reference string to a canonical form only if every verse in it exists locally. */
export function verifyRef(raw: string): { ref: string; parsed: Ref } | null {
  const parsed = parseRef(raw);
  if (!parsed) return null;
  const vs = versesForRef(translationId(), parsed);
  if (!vs.length) return null;
  if (parsed.vStart !== undefined && !vs.some((v) => v.verse === (parsed.vEnd ?? parsed.vStart))) return null;
  return { ref: formatRef(parsed), parsed };
}
const readingLead = (ref: string) => { const r = parseRef(ref)!; const b = BOOKS[r.book - 1]; return `${b.name}${/^Psalms?$/i.test(b.name) ? "" : ""}, chapter ${r.chapter}${r.vStart ? (r.vEnd && r.vEnd !== r.vStart ? `, verses ${r.vStart} through ${r.vEnd}` : `, verse ${r.vStart}`) : ""}`; };

// ---------------------------------------------------------------- model calls
const clean = (t: string) => t
  .replace(/<think>[\s\S]*?<\/think>/g, "")
  .replace(/^\s*(sure|certainly|of course|here(?:'s| is)[^\n]*)[:!.]?\s*\n/i, "")
  .replace(/^\s{0,3}#{1,6}\s*/gm, "").replace(/\*\*|__/g, "").replace(/^\s*[-*•]\s+/gm, "").replace(/^\s*\d+[.)]\s+/gm, "")
  .replace(/\[(?!pause\]|beat\])[^\]\n]{0,80}\]/gi, "")
  .replace(/\(?\b(?:word count|approximately \d+ words)[^)\n]*\)?/gi, "")
  .replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();

async function ask(job: JobCtl, prompt: string, context?: string, json = false, maxTokens?: number): Promise<string> {
  if (job.cancel) throw new Cancelled();
  const st = await rt.status();
  if (!st.reachable) { try { await rt.start(); } catch { /* surfaced by complete() */ } }
  if (job.id) job.live = "";
  const onToken = json || !job.id ? undefined : (t: string) => {
    job.live = (job.live ?? "") + t;
    if (Date.now() - (job.lastEmit ?? 0) > 400) { job.lastEmit = Date.now(); emit("pulpit:live", { sermonId: job.id, text: job.live!.slice(-700) }); }
  };
  let out: string;
  try { out = await complete("pastor", prompt, context, json, maxTokens ?? (json ? 700 : 1400), onToken, job.ac?.signal); }
  catch (e) { if (job.cancel) throw new Cancelled(); throw e; }
  if (job.cancel) throw new Cancelled();
  return json ? out : clean(out);
}
function parseJson<T>(raw: string, schema: z.ZodType<T>): T | null {
  const m = raw.match(/\{[\s\S]*\}/);
  if (!m) return null;
  try { const r = schema.safeParse(JSON.parse(m[0])); return r.success ? r.data : null; } catch { return null; }
}

// ---------------------------------------------------------------- research
interface Passage { ref: string; text: string }
interface Research { passages: Passage[]; library: { title: string; excerpt: string }[]; keywords: string[] }
const STOP = new Set("about after again against because before being between could does doing during each from have having into more most other over same should some such than that their them then there these they this those through under until very were what when where which while with without would your through overcoming understanding living walking power".split(" "));
const SCOPE: Record<string, [number, number]> = { ot: [1, 39], nt: [40, 66], gospels: [40, 43], psalms: [19, 19] };

function research(cfg: SermonConfig, topic?: SermonTopic): Research {
  const words = [...new Set(`${cfg.subject} ${cfg.title ?? ""} ${topic?.keywords ?? ""}`.toLowerCase().match(/[a-z]{4,}/g) ?? [])].filter((w) => !STOP.has(w)).slice(0, 8);
  const refs: string[] = [...(topic?.refs ?? [])];
  for (const r of (cfg.extraRefs ?? "").split(/[;\n]+/).map((s) => s.trim()).filter(Boolean)) refs.push(r);
  const tid = translationId();
  const scope = cfg.scripture && SCOPE[cfg.scripture];
  if (words.length) {
    const q = words.slice(0, 5).map((w) => `"${w}"`).join(" OR ");
    try {
      const hit = (extra: string, args: unknown[]) => db().prepare(`SELECT v.book, v.chapter, v.verse FROM bible_verse_fts f JOIN bible_verse v ON v.id = f.rowid WHERE bible_verse_fts MATCH ? AND v.translation_id = ? ${extra} ORDER BY rank LIMIT 6`).all(q, tid, ...args) as { book: number; chapter: number; verse: number }[];
      const groups = scope ? [hit("AND v.book BETWEEN ? AND ?", [...scope])] : [hit("AND v.book <= 39", []), hit("AND v.book >= 40", [])];
      for (const rows of groups) for (const r of rows) refs.push(formatRef({ book: r.book, chapter: r.chapter, vStart: r.verse }));
    } catch { /* FTS syntax edge cases: anchors alone are enough */ }
  }
  const seen = new Set<string>(), passages: Passage[] = [];
  for (const raw of refs) {
    const v = verifyRef(raw);
    if (!v || seen.has(v.ref)) continue;
    if (scope && (v.parsed.book < scope[0] || v.parsed.book > scope[1]) && !topic?.refs.includes(raw) && !cfg.extraRefs?.includes(raw)) continue;
    seen.add(v.ref);
    passages.push({ ref: v.ref, text: passageText(v.parsed, 12) });
  }
  return { passages: passages.slice(0, 14), library: [], keywords: words };
}
async function libraryNotes(subject: string): Promise<Research["library"]> {
  try { return (await retrieve(subject, null, 3)).map((h) => ({ title: h.title, excerpt: h.text.replace(/\s+/g, " ").slice(0, 420) })); } catch { return []; }
}

// ---------------------------------------------------------------- outline
const outlineSchema = z.object({
  title: z.string().optional(), central_message: z.string().optional(), reading: z.string().optional(),
  points: z.array(z.object({ heading: z.string(), summary: z.string(), ref: z.string().optional() })).min(1).max(8),
  examples: z.array(z.object({ who: z.string(), summary: z.string(), ref: z.string().optional() })).max(5).optional(),
  applications: z.array(z.string()).max(8).optional(), reflection_questions: z.array(z.string()).max(8).optional(), key_lessons: z.array(z.string()).max(8).optional(),
  interpretive_note: z.string().optional(),
});
type Outline = z.infer<typeof outlineSchema>;

async function makeOutline(job: JobCtl, cfg: SermonConfig, res: Research, topic?: SermonTopic): Promise<Outline> {
  const refList = res.passages.slice(0, 10).map((p) => `${p.ref}: ${p.text.slice(0, 90)}`).join("\n");
  const prompt = `Plan a sermon. Subject: ${cfg.subject}${cfg.title ? `\nWorking title: ${cfg.title}` : ""}${cfg.message ? `\nCentral message wanted: ${cfg.message}` : topic ? `\nSuggested central message: ${topic.message}` : ""}
Use ONLY these passages (do not cite any other reference):
${refList}
${res.library.length ? "Theological background from the user's library:\n" + res.library.map((l) => `- ${l.title}: ${l.excerpt}`).join("\n") + "\n" : ""}Reply with JSON only, exactly in this shape:
{"title":"","central_message":"one sentence","reading":"one reference from the list","points":[{"heading":"","summary":"1 sentence","ref":"a reference from the list"}],"examples":[{"who":"a biblical person or event","summary":"1-2 sentences","ref":"from the list"}],"applications":["concrete step"],"reflection_questions":["question"],"key_lessons":["short lesson"],"interpretive_note":"one sentence naming any real disagreement among Christians on this subject, or an empty string"}
Give 3 points, 2 examples, 3 applications, 3 reflection questions and 3 key lessons. Keep every value under 20 words.`;
  for (let i = 0; i < 2; i++) {
    const o = parseJson(await ask(job, prompt, undefined, true), outlineSchema);
    if (o) return o;
  }
  // Deterministic fallback: derive an outline from the verified passages.
  const ps = res.passages;
  return {
    title: cfg.title ?? topic?.title, central_message: cfg.message ?? topic?.message ?? cfg.subject, reading: ps[0]?.ref,
    points: ps.slice(0, 4).map((p, i) => ({ heading: ["What the Scripture says", "Why it matters", "How God meets us here", "Walking it out"][i] ?? "Further reflection", summary: `Reflect on ${p.ref} in relation to ${cfg.subject}`, ref: p.ref })),
    examples: ps.slice(1, 3).map((p) => ({ who: p.ref, summary: `The account in ${p.ref}`, ref: p.ref })),
    applications: ["Bring this honestly to God in prayer this week.", "Talk with a trusted friend, mentor or pastor about it.", "Choose one small, specific step and take it.", "Return to this passage again, slowly."],
    reflection_questions: ["Where do I need this truth most right now?", "What would it look like to trust God in this?", "Who can walk with me in this?"],
    key_lessons: [topic?.message ?? cfg.subject],
  };
}

// ---------------------------------------------------------------- planning
interface Planned extends SectionSpec { idx: number; words: number }
function wordsFor(minutes: number, speed: number) { return Math.round(minutes * SPEECH_WPM * speed); }
const PART = 420;

const CAPS: Partial<Record<SectionKind, number>> = { welcome: 110, prayer: 150, closing_prayer: 170, reflection: 260, intro: 330 };
/**
 * Turns minutes into word budgets. Prayers, welcome and reflection do not need to be padded to fill their time slot (a short
 * prayer is a better prayer, and a local model pays for every word), so their surplus goes to the teaching sections.
 */
function expand(plan: SectionSpec[], speed: number): Planned[] {
  const base = plan.map((s) => ({ s, w: wordsFor(s.minutes, speed) }));
  let surplus = 0;
  for (const b of base) { const cap = CAPS[b.s.kind]; if (cap && b.w > cap) { surplus += b.w - cap; b.w = cap; } }
  const grow = base.filter((b) => ["teaching", "example", "application"].includes(b.s.kind));
  const gw = grow.reduce((a, b) => a + b.w, 0);
  if (gw) for (const b of grow) b.w += Math.round((surplus * b.w) / gw);
  const out: Planned[] = [];
  for (const { s, w } of base) {
    const parts = (s.kind === "teaching" || s.kind === "example") ? Math.max(1, Math.round(w / PART)) : 1;
    for (let p = 0; p < parts; p++) out.push({ ...s, idx: out.length, words: Math.round(w / parts) });
  }
  return out;
}

// ---------------------------------------------------------------- writing
interface Ctx { cfg: SermonConfig; title: string; message: string; style: string; outline: Outline; res: Research; used: string[]; refs: Set<string> }
const lastSentences = (t: string, n = 2) => (t.match(/[^.!?]+[.!?]+/g) ?? []).slice(-n).join(" ").trim();

async function writeProse(job: JobCtl, task: string, targetWords: number, c: Ctx, context: string): Promise<string> {
  const prompt = `${task}\nLength: about ${targetWords} words. Delivery: ${c.style}. Plain spoken prose in paragraphs separated by blank lines. You may insert the marker [pause] (very sparingly, at most twice) after an important statement.`;
  const text = await ask(job, prompt, context, false, Math.round(targetWords * 1.5) + 80);
  return trimTo(text, targetWords);
}
/** Small local models overshoot their word budget; cut at a sentence boundary so a 30-minute sermon stays near 30 minutes. */
function trimTo(text: string, targetWords: number): string {
  const cap = Math.round(targetWords * 1.3);
  if (targetWords < 80 || countWords(text) <= cap) return text;
  const sentences = text.match(/[^.!?]+[.!?]+["')\]]*\s*|\n+|[^.!?]+$/g) ?? [text];
  let out = "", n = 0;
  for (const sen of sentences) { const w = countWords(sen); if (n + w > cap && n >= targetWords * 0.8) break; out += sen; n += w; }
  return out.trim();
}
const ctxHeader = (c: Ctx) => `Sermon: "${c.title}". Central message: ${c.message}. ${c.outline.interpretive_note ? "Note on disagreement among Christians: " + c.outline.interpretive_note : ""}`;
const verseBlock = (ref?: string, max = 900) => { const v = ref && verifyRef(ref); return v ? `Verses for ${v.ref} (quote only this wording):\n${passageText(v.parsed, 14).slice(0, max)}` : ""; };

async function writeSection(job: JobCtl, s: Planned, partOf: { n: number; total: number }, c: Ctx): Promise<{ body: string; ref?: string; hymnId?: number; heading?: string }> {
  const h = ctxHeader(c), o = c.outline;
  switch (s.kind) {
    case "welcome": {
      const t = await writeProse(job, `Write the welcome that opens this message. Greet listeners warmly and naturally, name the subject, and say in one honest, natural sentence that this is an AI-prepared devotional message built from Scripture, not a service led by an ordained pastor, and that it is meant to encourage real church community, not replace it. Speak directly to the listener.`, s.words, c, h);
      return { body: /\bAI\b|artificial/i.test(t) ? t : `${t}\n\nA word of honesty: this message was prepared by an AI teaching assistant from Scripture, not by an ordained pastor.` };
    }
    case "prayer": return { body: await writeProse(job, `Write a short opening prayer addressed to God, humble and plain, asking for attention and understanding as we hear Scripture on "${c.cfg.subject}". Begin with "Let us pray." Do not claim that God has promised any particular result, and end with "Amen."`, s.words, c, h) };
    case "intro": return { body: await writeProse(job, `Introduce the subject "${c.cfg.subject}": open with a human situation or honest question that the listeners will recognise, say why this matters, state the central message in your own words, and tell them briefly where we are going.`, s.words, c, h) };
    case "scripture": {
      const ref = c.res.passages.find((p) => p.ref === o.reading)?.ref ?? c.res.passages[0]?.ref;
      const v = ref ? verifyRef(ref) : null;
      if (!v) return { body: "" };
      const txt = passageText(v.parsed, 22);
      const ctxWords = Math.max(60, s.words - countWords(txt));
      const ctx = await writeProse(job, `Give the biblical context for ${v.ref}: who wrote it or who is speaking, to whom, the situation, and what to listen for. Use only well-established facts and hedge honestly where scholars disagree. Do NOT quote the passage itself.`, Math.min(ctxWords, 260), c, h + "\n" + verseBlock(v.ref));
      c.refs.add(v.ref);
      return { ref: v.ref, heading: v.ref, body: `Our Scripture reading is from ${readingLead(v.ref)}. Please listen.\n\n${txt}\n\nHere ends the reading.\n\n${ctx}` };
    }
    case "teaching": {
      const pts = o.points, pt = pts[Math.min(pts.length - 1, Math.floor(((partOf.n) * pts.length) / partOf.total))];
      const sub = pts.filter((p) => p === pt).length > 0 && partOf.total > pts.length ? ` This is part ${partOf.n + 1} of ${partOf.total} of the message; take a fresh angle (what the text says, then its context and meaning, then its implications for us) rather than repeating.` : "";
      const ref = pt.ref && verifyRef(pt.ref) ? pt.ref : c.res.passages[partOf.n % Math.max(1, c.res.passages.length)]?.ref;
      if (ref) c.refs.add(verifyRef(ref)!.ref);
      const prev = c.used.length ? ` Already covered earlier (do not repeat): ${c.used.slice(-4).join("; ")}.` : "";
      const t = await writeProse(job, `Teach this point of the sermon: "${pt.heading}". ${pt.summary}.${sub} Explain the passage carefully, separating what the text says from interpretation and from personal application. When you quote, copy the supplied wording exactly and give the reference.${prev}`, s.words, c, `${h}\n${verseBlock(ref)}`);
      c.used.push(pt.heading);
      return { body: t, ref, heading: pt.heading };
    }
    case "example": {
      const ex = o.examples ?? [];
      const e = ex.length ? ex[partOf.n % ex.length] : { who: "a biblical example", summary: o.central_message ?? "", ref: c.res.passages[0]?.ref };
      const ref = e.ref && verifyRef(e.ref) ? e.ref : c.res.passages[(partOf.n + 1) % Math.max(1, c.res.passages.length)]?.ref;
      if (ref) c.refs.add(verifyRef(ref)!.ref);
      const t = await writeProse(job, `Tell the biblical example of ${e.who} (${e.summary}) as it appears in Scripture, then draw out what it teaches about our subject. Stay within what the text actually says; mark any inference as your own reading.`, s.words, c, `${h}\n${verseBlock(ref)}`);
      return { body: t, ref, heading: e.who };
    }
    case "application": return { body: await writeProse(job, `Give practical, realistic applications of this message. Cover these steps in flowing prose: ${(o.applications ?? []).join("; ")}. Be gentle and concrete, avoid guilt, and where the subject touches addiction, depression or crisis, say clearly that trained professionals and trusted people are part of God's help and that no one should walk alone.`, s.words, c, h) };
    case "reflection": return { body: await writeProse(job, `Lead a quiet closing reflection. Invite the listener to pause. Ask these questions one at a time in your own words, with a [pause] after each, leaving space for thought: ${(o.reflection_questions ?? []).join(" | ")}. Do not give answers.`, s.words, c, h) };
    case "closing_prayer": return { body: await writeProse(job, `Write a closing prayer addressed to God: gratitude for what we have heard, honesty about our weakness, and trust in God's mercy for the subject "${c.cfg.subject}". Begin with "Let us pray." End with "Amen." Do not make guarantees of healing, success or outcomes.`, s.words, c, h) };
    case "benediction": {
      const v = verifyRef("Numbers 6:24-26");
      const bless = v ? passageText(v.parsed) : "";
      if (v) c.refs.add(v.ref);
      return { ref: v?.ref, body: `Hear this ancient blessing from ${v ? readingLead(v.ref) : "Scripture"}.\n\n${bless}\n\nGo in peace. May you find a community of faith to walk with, and may God keep you in grace. Amen.` };
    }
    case "hymn": return { body: "" };
  }
}

// ---------------------------------------------------------------- validation
const REF_RE = /\b(?:[1-3]\s)?(?:[A-Z][a-z]+(?:\s(?:of\s)?[A-Z][a-z]+)*)\s\d{1,3}:\d{1,3}(?:\s?[-–]\s?\d{1,3})?/g;
/** Verifies every Scripture reference mentioned in spoken text; unknown references are removed and reported. */
export function validateText(body: string): { body: string; removed: string[]; verified: string[] } {
  const removed: string[] = [], verified: string[] = [];
  const fixed = body.replace(REF_RE, (m) => {
    if (!parseRef(m)) return m; // not a Bible book (e.g. "Chapter 3:2" prose) -> leave
    const v = verifyRef(m);
    if (v) { verified.push(v.ref); return m; }
    removed.push(m);
    return "this passage";
  });
  return { body: fixed, removed, verified };
}
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
function unverifiedQuotes(body: string, corpus: string): string[] {
  const hay = norm(corpus);
  const out: string[] = [];
  for (const m of body.matchAll(/[“"]([^”"]{40,400})[”"]/g)) if (!hay.includes(norm(m[1]).slice(0, 60))) out.push(m[1].slice(0, 100));
  return out;
}

// ---------------------------------------------------------------- generation pipeline
const progress = (sermonId: number, stage: string, message: string, pct: number, patch: Partial<JobState> = {}) => {
  db().prepare("UPDATE sermon SET progress = ? WHERE id = ?").run(message, sermonId);
  const st = jobStates.get(sermonId);
  if (st) Object.assign(st, { stage, message, pct: Math.round(pct) }, patch);
  emit("pulpit:progress", { sermonId, stage, message, pct: Math.round(pct), state: st });
};

function recentTopicIds(): { topicIds: string[]; titles: string[] } {
  const rows = db().prepare("SELECT title, config FROM sermon ORDER BY id DESC LIMIT 40").all() as { title: string; config: string }[];
  return { topicIds: rows.map((r) => { try { return (JSON.parse(r.config) as SermonConfig).topicId ?? ""; } catch { return ""; } }).filter(Boolean), titles: rows.map((r) => r.title) };
}

async function recommendHymns(job: JobCtl, cfg: SermonConfig, topic: SermonTopic | undefined, n: number, avoid: number[] = []): Promise<number[]> {
  const rows = db().prepare("SELECT id, title, themes FROM hymn").all() as { id: number; title: string; themes: string }[];
  const fallback = suggestHymns(`${cfg.subject} ${cfg.title ?? ""} ${topic?.keywords ?? ""}`, topic?.hymns ?? [], n + avoid.length).filter((i) => !avoid.includes(i));
  return fallback.slice(0, n); // rule-based (topic hymns + theme keywords): instant, and the listener can replace any hymn
}

export async function generateSermon(cfg: SermonConfig): Promise<number> {
  const isService = cfg.kind === "service";
  let topic = cfg.topicId ? TOPICS.find((t) => t.id === cfg.topicId) : TOPICS.find((t) => t.title === cfg.title);
  const style = DELIVERY_STYLES.find((d) => d.id === cfg.delivery)?.prompt ?? cfg.delivery ?? DELIVERY_STYLES[0].prompt;
  const plan = (cfg.plan?.length ? cfg.plan : isService ? servicePlan(cfg.minutes) : sermonPlan(cfg.minutes, cfg.hymns, cfg.closingPrayer));
  const sermonId = Number(db().prepare("INSERT INTO sermon (kind, title, subject, central_message, delivery, voice_id, speed, target_minutes, status, config) VALUES (?,?,?,?,?,?,?,?, 'writing', ?)")
    .run(isService ? "service" : "sermon", cfg.title?.trim() || topic?.title || "Untitled message", cfg.subject, cfg.message ?? topic?.message ?? "", cfg.delivery, cfg.voice, cfg.speed, cfg.minutes, JSON.stringify({ ...cfg, topicId: topic?.id ?? cfg.topicId })).lastInsertRowid);
  startJob(sermonId, cfg, false);
  return sermonId;
}

/** Runs (or resumes) the writing pipeline for a sermon row. Resuming reuses the saved outline and hymn picks and skips every section already written. */
function startJob(sermonId: number, cfg: SermonConfig, resume: boolean): void {
  const isService = cfg.kind === "service";
  let topic = cfg.topicId ? TOPICS.find((t) => t.id === cfg.topicId) : TOPICS.find((t) => t.title === cfg.title);
  const style = DELIVERY_STYLES.find((d) => d.id === cfg.delivery)?.prompt ?? cfg.delivery ?? DELIVERY_STYLES[0].prompt;
  const plan = (cfg.plan?.length ? cfg.plan : isService ? servicePlan(cfg.minutes) : sermonPlan(cfg.minutes, cfg.hymns, cfg.closingPrayer));
  const job: JobCtl = { cancel: false, ac: new AbortController(), id: sermonId };
  jobs.set(sermonId, job);
  db().prepare("UPDATE sermon SET status = 'writing' WHERE id = ?").run(sermonId);
  jobStates.set(sermonId, { sermonId, kind: isService ? "service" : "sermon", title: cfg.title?.trim() || topic?.title || "Today’s Message", stage: "research", message: resume ? "Resuming…" : "Starting…", pct: 1, startedAt: Date.now(), sections: [], words: 0, targetWords: 0 });
  void (async () => {
    try {
      const saved = resume ? (JSON.parse((db().prepare("SELECT research FROM sermon WHERE id = ?").get(sermonId) as { research: string }).research || "{}") as { outline?: Outline; title?: string; message?: string; chosen?: number[] }) : {};
      if (cfg.auto && !resume) {
        progress(sermonId, "topic", "Choosing a subject from the topic library…", 2);
        const t = await todaysMessage(job);
        cfg = { ...cfg, title: t.title, subject: t.subject, message: t.message, topicId: t.topicId, auto: false };
        topic = TOPICS.find((x) => x.id === t.topicId);
        db().prepare("UPDATE sermon SET title = ?, subject = ?, central_message = ?, config = ? WHERE id = ?").run(t.title, t.subject, t.message, JSON.stringify(cfg), sermonId);
        const js = jobStates.get(sermonId); if (js) js.title = t.title;
      }
      progress(sermonId, "research", "Gathering Scripture from your local Bible…", 5);
      const res = research(cfg, topic);
      if (!res.passages.length) throw new Error("No Scripture passages could be found for this subject in the local Bible.");
      res.library = await libraryNotes(cfg.subject);
      db().prepare("UPDATE sermon SET research = ? WHERE id = ?").run(JSON.stringify({ passages: res.passages.map((p) => p.ref), library: res.library.map((l) => l.title), keywords: res.keywords }), sermonId);

      progress(sermonId, "outline", "Planning the outline (one short model call)…", 8);
      const outline = saved.outline ?? await makeOutline(job, cfg, res, topic);
      const title = saved.title ?? (cfg.title?.trim() || outline.title?.trim() || topic?.title || "Untitled message");
      const message = saved.message ?? (cfg.message?.trim() || outline.central_message?.trim() || topic?.message || cfg.subject);
      const planned = expand(plan, cfg.speed);
      const totalWords = planned.reduce((a, s) => a + s.words, 0);
      db().prepare("UPDATE sermon SET title = ?, central_message = ?, key_lessons = ?, reflection_questions = ? WHERE id = ?").run(title, message, JSON.stringify(outline.key_lessons ?? []), JSON.stringify(outline.reflection_questions ?? []), sermonId);

      // Hymn choices (recommendations the listener can replace or remove).
      const hymnSlots = planned.filter((s) => s.kind === "hymn");
      const chosen: number[] = saved.chosen ? [...saved.chosen] : [];
      if (hymnSlots.length && !saved.chosen) {
        const need = hymnSlots.filter((s) => !s.hymnId).length;
        progress(sermonId, "hymns", "Choosing hymns to accompany the message…", 12);
        const recs = need ? await recommendHymns(job, cfg, topic, need, hymnSlots.map((s) => s.hymnId ?? 0)) : [];
        for (const s of hymnSlots) chosen.push(s.hymnId ?? recs.shift() ?? 0);
      }

      // Persist everything a resume needs: the outline and hymn picks must not change between runs.
      db().prepare("UPDATE sermon SET research = json_set(research, '$.outline', json(?), '$.title', ?, '$.message', ?, '$.chosen', json(?)) WHERE id = ?").run(JSON.stringify(outline), title, message, JSON.stringify(chosen), sermonId);
      const c: Ctx = { cfg, title, message, style, outline, res, used: [], refs: new Set() };
      const labelOf = (s: Planned) => s.kind === "hymn" ? `Hymn: ${s.heading ?? "interlude"}` : `${SECTION_LABELS[s.kind]}${s.kind === "teaching" || s.kind === "example" ? ` ${planned.filter((x) => x.kind === s.kind && x.idx <= s.idx).length}` : ""}`;
      progress(sermonId, "writing", "Writing the sermon…", 14, { writeStartedAt: Date.now(), sections: planned.map((s) => ({ label: labelOf(s), done: false })), targetWords: totalWords - planned.filter((s) => s.kind === "hymn").reduce((a, s) => a + s.words, 0) });
      const markDone = (i: number) => { const st = jobStates.get(sermonId); if (st && st.sections[i]) st.sections[i].done = true; };
      const partTotals = new Map<SectionKind, number>(), partSeen = new Map<SectionKind, number>();
      for (const s of planned) partTotals.set(s.kind, (partTotals.get(s.kind) ?? 0) + 1);
      let written = 0, hymnN = 0, prevBody = "";
      const insertSection = db().prepare("INSERT INTO sermon_section (sermon_id, idx, kind, heading, body, scripture_ref, hymn_id, target_words) VALUES (?,?,?,?,?,?,?,?)");
      const corpus = res.passages.map((p) => p.text).join(" ");
      const removedAll: string[] = [], verifiedAll = new Set<string>(), quoteWarn: string[] = [];

      const have = new Map((db().prepare("SELECT id, idx, kind, heading, body, scripture_ref AS ref FROM sermon_section WHERE sermon_id = ?").all(sermonId) as { id: number; idx: number; kind: string; heading: string; body: string; ref: string | null }[]).map((r) => [r.idx, r]));
      for (const r of db().prepare("SELECT ref FROM sermon_scripture WHERE sermon_id = ?").all(sermonId) as { ref: string }[]) verifiedAll.add(r.ref);
      let baseWords = 0;

      for (const s of planned) {
        const prior = have.get(s.idx);
        if (prior && (s.kind === "hymn" || prior.body.trim())) { // written before a pause: keep it and move on
          if (s.kind === "hymn") hymnN++;
          else { partSeen.set(s.kind, (partSeen.get(s.kind) ?? 0) + 1); written += countWords(prior.body); baseWords = written; if (s.kind === "teaching") c.used.push(prior.heading); if (prior.ref) c.refs.add(prior.ref); prevBody = prior.body; }
          markDone(s.idx);
          sectionHook?.(sermonId, prior.id); // voice anything that was not rendered before the pause
          continue;
        }
        progress(sermonId, "writing", `Writing: ${labelOf(s)}…`, 15 + (written / Math.max(1, totalWords)) * 80, { words: written });
        if (s.kind === "hymn") {
          const hid = chosen[hymnN++];
          const hy = hid ? hymnById(hid) : null;
          if (hy) { const rid = Number(insertSection.run(sermonId, s.idx, "hymn", s.heading ?? hy.title, hy.lyrics, null, hy.id, 0).lastInsertRowid); sectionHook?.(sermonId, rid); db().prepare("INSERT OR IGNORE INTO sermon_hymn (sermon_id, hymn_id, suggested) VALUES (?,?,1)").run(sermonId, hy.id); }
          else insertSection.run(sermonId, s.idx, "hymn", s.heading ?? "Worship interlude", "", null, null, 0);
          markDone(s.idx);
          continue;
        }
        const n = partSeen.get(s.kind) ?? 0; partSeen.set(s.kind, n + 1);
        const r = await writeSection(job, s, { n, total: partTotals.get(s.kind) ?? 1 }, c);
        const v = validateText(r.body);
        // Scripture readings are verbatim from the local Bible; only commentary text is rewritten by the validator.
        const body = s.kind === "scripture" || s.kind === "benediction" ? r.body : v.body;
        v.removed.forEach((x) => removedAll.push(x)); v.verified.forEach((x) => verifiedAll.add(x));
        if (s.kind === "teaching" || s.kind === "example") quoteWarn.push(...unverifiedQuotes(body, corpus));
        if (!body.trim() || body === prevBody) continue;
        prevBody = body;
        const rid = Number(insertSection.run(sermonId, s.idx, s.kind, r.heading ?? s.heading ?? SECTION_LABELS[s.kind], body, r.ref ?? null, null, s.words).lastInsertRowid);
        written += countWords(body);
        markDone(s.idx);
        progress(sermonId, "writing", `Finished ${labelOf(s)}`, 15 + (written / Math.max(1, totalWords)) * 80, { words: written });
        emit("pulpit:section", { sermonId });
        sectionHook?.(sermonId, rid);
        db().prepare("UPDATE sermon SET word_count = ? WHERE id = ?").run(written, sermonId);
      }

      for (const ref of c.refs) verifiedAll.add(ref);
      const insRef = db().prepare("INSERT OR IGNORE INTO sermon_scripture (sermon_id, ref, verified) VALUES (?,?,1)");
      for (const ref of verifiedAll) insRef.run(sermonId, ref);
      reindex(sermonId);
      const hymnSecs = db().prepare("SELECT id, hymn_id AS hid FROM sermon_section WHERE sermon_id = ? AND hymn_id IS NOT NULL").all(sermonId) as { id: number; hid: number }[];
      for (const hs of hymnSecs) db().prepare("UPDATE sermon_hymn SET section_id = ? WHERE sermon_id = ? AND hymn_id = ?").run(hs.id, sermonId, hs.hid);
      const dur = estimateSeconds(written, cfg.speed) + hymnSlots.length * 4 * 60;
      db().prepare("UPDATE sermon SET status='ready', duration_sec = ?, word_count = ?, progress = '', validation = ?, model = ? WHERE id = ?")
        .run(dur, written, JSON.stringify({ verified: [...verifiedAll], removed: removedAll, unverifiedQuotes: [...new Set(quoteWarn)].slice(0, 12), source: "Local Bible (default translation)" }), getAllSettings().aiModel, sermonId);
      const secs = (Date.now() - (jobStates.get(sermonId)?.startedAt ?? Date.now())) / 1000;
      if (written - baseWords > 100 && secs > 20) db().prepare("INSERT INTO audio_preference (key, value) VALUES ('genWps', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(JSON.stringify(+((written - baseWords) / secs).toFixed(2)));
      progress(sermonId, "done", "Sermon ready.", 100);
      emit("pulpit:done", { sermonId });
    } catch (e) {
      const paused = e instanceof Cancelled;
      const msg = paused ? "Paused. Everything written so far is kept." : e instanceof Error ? e.message : String(e);
      const stage = paused ? "paused" : "failed";
      db().prepare("UPDATE sermon SET status = ?, progress = ? WHERE id = ?").run(stage, msg, sermonId);
      emit("pulpit:progress", { sermonId, stage, message: msg, pct: 0, state: { ...(jobStates.get(sermonId) ?? { sermonId, kind: cfg.kind ?? "sermon", title: "", startedAt: Date.now(), sections: [], words: 0, targetWords: 0 }), stage, message: msg } });
    } finally { jobs.delete(sermonId); setTimeout(() => jobStates.delete(sermonId), 60_000); }
  })();
}

/** Continues a paused or failed sermon from the first section that has not been written. */
export function resumeSermon(id: number): void {
  if (jobs.has(id)) return;
  const r = db().prepare("SELECT config, status FROM sermon WHERE id = ?").get(id) as { config: string; status: string } | undefined;
  if (!r) throw new Error("Sermon not found");
  if (r.status === "ready") return;
  startJob(id, JSON.parse(r.config) as SermonConfig, true);
}

// ---------------------------------------------------------------- Today's Message
export async function todaysMessage(job: JobCtl = { cancel: false }): Promise<{ topicId: string; title: string; subject: string; message: string }> {
  const { topicIds, titles } = recentTopicIds();
  const rank = (t: SermonTopic) => { const i = topicIds.indexOf(t.id); return i < 0 ? 1e6 + Math.random() : i; }; // never-used first, then least recently used
  const cands = [...TOPICS].sort((a, b) => rank(b) - rank(a)).slice(0, 4);
  // Rotation alone gives variety and costs no model time: least-recently-used topics first, random among the first few.
  const pick = cands[Math.floor(Math.random() * Math.min(3, cands.length))];
  const title = pick.title, message = pick.message;
  return { topicId: pick.id, title, subject: pick.subject, message };
}

// ---------------------------------------------------------------- editing helpers
const reindex = (sermonId: number) => {
  const d = db();
  d.prepare("UPDATE sermon_section SET idx = -idx - 1 WHERE sermon_id = ?").run(sermonId);
  const rows = d.prepare("SELECT id FROM sermon_section WHERE sermon_id = ? ORDER BY -idx").all(sermonId) as { id: number }[];
  rows.forEach((r, i) => d.prepare("UPDATE sermon_section SET idx = ? WHERE id = ?").run(i, r.id));
};

export function registerSermonRpc(): void {
  rpc("pulpit.topics", z.undefined(), () => TOPICS.map(({ id, title, subject, message }) => ({ id, title, subject, message })));
  rpc("pulpit.todays", z.undefined(), () => todaysMessage());
  rpc("pulpit.generate", z.object({
    title: z.string().max(200).optional(), subject: z.string().trim().min(3).max(1000), message: z.string().max(600).optional(),
    scripture: z.enum(["both", "ot", "nt", "gospels", "psalms"]).optional(), extraRefs: z.string().max(400).optional(),
    minutes: z.number().int().min(5).max(120), voice: z.string(), speed: z.number().min(0.7).max(1.4), delivery: z.string().max(80), hymns: z.boolean(), closingPrayer: z.boolean(),
    topicId: z.string().optional(), kind: z.enum(["sermon", "service"]).optional(), auto: z.boolean().optional(),
    plan: z.array(z.object({ kind: z.string(), minutes: z.number().min(0.5).max(90), heading: z.string().optional(), hymnId: z.number().int().optional() })).max(30).optional(),
  }), (cfg) => generateSermon(cfg as SermonConfig));
  rpc("pulpit.jobs", z.undefined(), () => [...jobStates.values()].filter((j) => jobs.has(j.sermonId)));
  rpc("pulpit.cancel", z.object({ id: z.number().int() }), ({ id }) => { const j = jobs.get(id); if (j) { j.cancel = true; j.ac?.abort(); } });
  rpc("pulpit.resume", z.object({ id: z.number().int() }), ({ id }) => resumeSermon(id));
  /** "Keep what is written": closes a paused sermon as finished, with only the sections that exist. */
  rpc("pulpit.finish", z.object({ id: z.number().int() }), ({ id }) => {
    if (jobs.has(id)) throw new Error("Pause the writing first.");
    reindex(id);
    const w = (db().prepare("SELECT body FROM sermon_section WHERE sermon_id = ? AND kind != 'hymn'").all(id) as { body: string }[]).reduce((a, r) => a + countWords(r.body), 0);
    const sp = (db().prepare("SELECT speed FROM sermon WHERE id = ?").get(id) as { speed: number }).speed;
    db().prepare("UPDATE sermon SET status = 'ready', progress = '', word_count = ?, duration_sec = ? WHERE id = ?").run(w, estimateSeconds(w, sp), id);
    for (const r of db().prepare("SELECT DISTINCT scripture_ref AS ref FROM sermon_section WHERE sermon_id = ? AND scripture_ref IS NOT NULL").all(id) as { ref: string }[]) db().prepare("INSERT OR IGNORE INTO sermon_scripture (sermon_id, ref, verified) VALUES (?,?,1)").run(id, r.ref);
  });
  rpc("pulpit.servicePlan", z.object({ minutes: z.number().int().min(10).max(120) }), ({ minutes }) => servicePlan(minutes));

  rpc("pulpit.sermon.setHymn", z.object({ sectionId: z.number().int(), hymnId: z.number().int().nullable() }), ({ sectionId, hymnId }) => {
    const sec = db().prepare("SELECT sermon_id AS sid, hymn_id AS hid FROM sermon_section WHERE id = ? AND kind = 'hymn'").get(sectionId) as { sid: number; hid: number | null } | undefined;
    if (!sec) throw new Error("Hymn section not found");
    if (hymnId === null) {
      db().prepare("DELETE FROM sermon_section WHERE id = ?").run(sectionId);
      if (sec.hid) db().prepare("DELETE FROM sermon_hymn WHERE sermon_id = ? AND hymn_id = ?").run(sec.sid, sec.hid);
      reindex(sec.sid);
    } else {
      const h = hymnById(hymnId); if (!h) throw new Error("Hymn not found");
      db().prepare("UPDATE sermon_section SET hymn_id = ?, heading = ?, body = ? WHERE id = ?").run(hymnId, h.title, h.lyrics, sectionId);
      db().prepare("DELETE FROM sermon_audio WHERE section_id = ?").run(sectionId);
      if (sec.hid) db().prepare("DELETE FROM sermon_hymn WHERE sermon_id = ? AND hymn_id = ?").run(sec.sid, sec.hid);
      db().prepare("INSERT OR REPLACE INTO sermon_hymn (sermon_id, section_id, hymn_id, suggested) VALUES (?,?,?,0)").run(sec.sid, sectionId, hymnId);
    }
  });
  rpc("pulpit.sermon.addHymn", z.object({ sermonId: z.number().int(), afterIdx: z.number().int(), hymnId: z.number().int() }), ({ sermonId, afterIdx, hymnId }) => {
    const h = hymnById(hymnId); if (!h) throw new Error("Hymn not found");
    db().transaction(() => {
      db().prepare("UPDATE sermon_section SET idx = idx + 1000000 WHERE sermon_id = ? AND idx > ?").run(sermonId, afterIdx);
      const id = Number(db().prepare("INSERT INTO sermon_section (sermon_id, idx, kind, heading, body, hymn_id) VALUES (?,?,?,?,?,?)").run(sermonId, afterIdx + 1, "hymn", h.title, h.lyrics, hymnId).lastInsertRowid);
      db().prepare("INSERT OR REPLACE INTO sermon_hymn (sermon_id, section_id, hymn_id, suggested) VALUES (?,?,?,0)").run(sermonId, id, hymnId);
      reindex(sermonId);
    })();
  });
  rpc("pulpit.sermon.editSection", z.object({ sectionId: z.number().int(), body: z.string().min(1).max(40000) }), ({ sectionId, body }) => {
    db().prepare("UPDATE sermon_section SET body = ? WHERE id = ? AND kind != 'hymn'").run(body, sectionId);
    db().prepare("DELETE FROM sermon_audio WHERE section_id = ?").run(sectionId); // text changed: its cached speech is stale
  });
}

export { Cancelled };
