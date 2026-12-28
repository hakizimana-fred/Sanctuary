import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { BOOKS, bookByName, parseRef, type Ref, type Translation, type Verse } from "../../shared/bible";
import { openDatabase } from "../database";
import { pickFiles } from "../filesystem";
import { rpc } from "../rpc";
import { logPractice } from "./practice";

const db = () => openDatabase();

// ---------- Importers ----------
interface ParsedBible { abbr: string; name: string; language: string; license: string; isSample: boolean; verses: [number, number, number, string][] }

function parseBibleJson(raw: string): ParsedBible {
  const j = z.object({
    abbr: z.string().min(1).max(12), name: z.string().min(1), language: z.string().default("en"), license: z.string().min(1), sample: z.boolean().default(false),
    books: z.union([z.record(z.string(), z.array(z.array(z.string()))), z.array(z.object({ name: z.string(), chapters: z.array(z.array(z.string())) }))]),
  }).parse(JSON.parse(raw));
  const entries: [string, string[][]][] = Array.isArray(j.books) ? j.books.map((b) => [b.name, b.chapters]) : Object.entries(j.books);
  const verses: ParsedBible["verses"] = [];
  for (const [bn, chapters] of entries) {
    const b = bookByName(bn);
    if (!b) throw new Error(`Unknown book name: ${bn}`);
    chapters.forEach((vs, ci) => vs.forEach((t, vi) => t && verses.push([b.id, ci + 1, vi + 1, t])));
  }
  return { abbr: j.abbr, name: j.name, language: j.language, license: j.license, isSample: j.sample, verses };
}

/** TSV: optional "#abbr=…", "#name=…", "#license=…" header lines, then Book<TAB>chapter<TAB>verse<TAB>text. */
function parseBibleTsv(raw: string, file: string): ParsedBible {
  const meta: Record<string, string> = {};
  const verses: ParsedBible["verses"] = [];
  for (const line of raw.split(/\r?\n/)) {
    if (!line.trim()) continue;
    if (line.startsWith("#")) { const m = line.match(/^#(\w+)\s*=\s*(.*)$/); if (m) meta[m[1]] = m[2].trim(); continue; }
    const [bn, c, v, ...t] = line.split("\t");
    const b = bookByName(bn);
    if (!b || !Number(c) || !Number(v)) throw new Error(`Bad line: ${line.slice(0, 80)}`);
    verses.push([b.id, Number(c), Number(v), t.join("\t").trim()]);
  }
  if (!meta.license) throw new Error("TSV import needs a '#license=…' header line so the text's licence is recorded.");
  const base = path.basename(file, path.extname(file));
  return { abbr: meta.abbr ?? base.slice(0, 12).toUpperCase(), name: meta.name ?? base, language: meta.language ?? "en", license: meta.license, isSample: meta.sample === "true", verses };
}

function insertBible(p: ParsedBible): number {
  const d = db();
  if (!p.verses.length) throw new Error("No verses found in file");
  if (d.prepare("SELECT 1 FROM bible_translation WHERE abbr = ?").get(p.abbr)) throw new Error(`A translation with abbreviation ${p.abbr} is already imported`);
  return d.transaction(() => {
    const id = Number(d.prepare("INSERT INTO bible_translation (abbr, name, language, license, is_sample) VALUES (?, ?, ?, ?, ?)").run(p.abbr, p.name, p.language, p.license, p.isSample ? 1 : 0).lastInsertRowid);
    const ins = d.prepare("INSERT OR REPLACE INTO bible_verse (translation_id, book, chapter, verse, text) VALUES (?, ?, ?, ?, ?)");
    for (const [b, c, v, t] of p.verses) ins.run(id, b, c, v, t);
    const s = d.prepare("SELECT value FROM settings WHERE key = 'defaultTranslation'").get();
    if (!s) d.prepare("INSERT INTO settings (key, value) VALUES ('defaultTranslation', ?)").run(String(id));
    return id;
  })();
}

// ---------- Queries ----------
const verseRow = (r: { translation_id: number; book: number; chapter: number; verse: number; text: string }): Verse => ({ translationId: r.translation_id, book: r.book, chapter: r.chapter, verse: r.verse, text: r.text });

export function versesForRef(translationId: number, r: Ref): Verse[] {
  const rows = r.vStart === undefined
    ? db().prepare("SELECT * FROM bible_verse WHERE translation_id = ? AND book = ? AND chapter = ? ORDER BY verse").all(translationId, r.book, r.chapter)
    : db().prepare("SELECT * FROM bible_verse WHERE translation_id = ? AND book = ? AND chapter = ? AND verse BETWEEN ? AND ? ORDER BY verse").all(translationId, r.book, r.chapter, r.vStart, r.vEnd ?? r.vStart);
  return (rows as Parameters<typeof verseRow>[0][]).map(verseRow);
}

function ftsQuery(q: string, mode: string): string {
  const words = q.match(/[\p{L}\p{N}']+/gu) ?? [];
  if (mode === "phrase") return `"${q.replace(/"/g, "")}"`;
  if (mode === "all") return words.map((w) => `"${w}"`).join(" AND ");
  if (mode === "any") return words.map((w) => `"${w}"`).join(" OR ");
  if (mode === "topic") return words.map((w) => `("${w}" OR "${w}"*)`).join(" OR ");
  return q; // boolean: raw FTS5 syntax (AND/OR/NOT/NEAR, parentheses)
}

const TESTAMENT_RANGE = { OT: [1, 39], NT: [40, 66] } as const;

export function registerScriptureRpc(): void {
  rpc("scripture.translations", z.undefined(), (): Translation[] =>
    (db().prepare("SELECT t.*, (SELECT COUNT(*) FROM bible_verse v WHERE v.translation_id = t.id) AS n FROM bible_translation t ORDER BY t.id").all() as { id: number; abbr: string; name: string; language: string; license: string; is_sample: number; n: number }[])
      .map((t) => ({ id: t.id, abbr: t.abbr, name: t.name, language: t.language, license: t.license, isSample: !!t.is_sample, verseCount: t.n })));

  rpc("scripture.import", z.undefined(), async () => {
    const [f] = await pickFiles("Import a Bible translation (.json or .tsv)", ["json", "tsv", "txt"]);
    if (!f) return null;
    const raw = fs.readFileSync(f, "utf8");
    const parsed = f.toLowerCase().endsWith(".json") ? parseBibleJson(raw) : parseBibleTsv(raw, f);
    return insertBible(parsed);
  });
  rpc("scripture.delete", z.object({ id: z.number().int() }), ({ id }) => { db().prepare("DELETE FROM bible_translation WHERE id = ?").run(id); });

  rpc("scripture.chapter", z.object({ translationId: z.number().int(), book: z.number().int().min(1).max(66), chapter: z.number().int().min(1) }),
    ({ translationId, book, chapter }) => versesForRef(translationId, { book, chapter }));
  rpc("scripture.passage", z.object({ translationId: z.number().int(), ref: z.string() }), ({ translationId, ref }) => {
    const r = parseRef(ref);
    return r ? versesForRef(translationId, r) : [];
  });
  rpc("scripture.chaptersWithText", z.object({ translationId: z.number().int(), book: z.number().int() }),
    ({ translationId, book }) => (db().prepare("SELECT DISTINCT chapter FROM bible_verse WHERE translation_id = ? AND book = ? ORDER BY chapter").all(translationId, book) as { chapter: number }[]).map((r) => r.chapter));

  rpc("scripture.search", z.object({
    q: z.string().min(1).max(300), mode: z.enum(["phrase", "all", "any", "boolean", "topic", "reference"]), translationId: z.number().int(),
    book: z.number().int().optional(), testament: z.enum(["OT", "NT"]).optional(), chapter: z.number().int().optional(), limit: z.number().int().max(500).default(200),
  }), (a) => {
    const ref = parseRef(a.q);
    if (a.mode === "reference") return { verses: ref ? versesForRef(a.translationId, ref).map((v) => ({ ...v, snippet: v.text })) : [], error: ref ? null : "Not a recognised reference" };
    const where: string[] = ["bible_verse_fts MATCH ?", "v.translation_id = ?"];
    const args: unknown[] = [ftsQuery(a.q, a.mode), a.translationId];
    if (a.book) { where.push("v.book = ?"); args.push(a.book); }
    if (a.testament) { where.push("v.book BETWEEN ? AND ?"); args.push(...TESTAMENT_RANGE[a.testament]); }
    if (a.chapter) { where.push("v.chapter = ?"); args.push(a.chapter); }
    try {
      const rows = db().prepare(`SELECT v.*, snippet(bible_verse_fts, 0, '[[', ']]', '…', 30) AS snippet FROM bible_verse_fts JOIN bible_verse v ON v.id = bible_verse_fts.rowid WHERE ${where.join(" AND ")} ORDER BY rank LIMIT ?`).all(...args, a.limit) as (Parameters<typeof verseRow>[0] & { snippet: string })[];
      return { verses: rows.map((r) => ({ ...verseRow(r), snippet: r.snippet })), error: null };
    } catch (e) {
      return { verses: [], error: `Search syntax error: ${e instanceof Error ? e.message : e}` };
    }
  });

  // Cross references (user-imported, e.g. OpenBible.info TSV: "From Verse<TAB>To Verse<TAB>Votes")
  rpc("scripture.importXrefs", z.undefined(), async () => {
    const [f] = await pickFiles("Import cross-references (.tsv)", ["tsv", "txt"]);
    if (!f) return 0;
    const ins = db().prepare("INSERT INTO cross_reference (book, chapter, verse, to_book, to_chapter, to_vstart, to_vend, votes) VALUES (?,?,?,?,?,?,?,?)");
    let n = 0;
    db().transaction(() => {
      for (const line of fs.readFileSync(f, "utf8").split(/\r?\n/)) {
        const [from, to, votes] = line.split("\t");
        const a = from && parseRef(from.replace(/^([1-3]?[A-Za-z]+)\.(\d+)\.(\d+)$/, "$1 $2:$3"));
        const parts = (to ?? "").split("-");
        const b = parts[0] && parseRef(parts[0].replace(/^([1-3]?[A-Za-z]+)\.(\d+)\.(\d+)$/, "$1 $2:$3"));
        const e = parts[1] && parseRef(parts[1].replace(/^([1-3]?[A-Za-z]+)\.(\d+)\.(\d+)$/, "$1 $2:$3"));
        if (!a || !b || a.vStart === undefined || b.vStart === undefined) continue;
        ins.run(a.book, a.chapter, a.vStart, b.book, b.chapter, b.vStart, e && e.vStart !== undefined && e.chapter === b.chapter ? e.vStart : b.vStart, Number(votes) || 0);
        n++;
      }
    })();
    return n;
  });
  rpc("scripture.xrefs", z.object({ translationId: z.number().int(), book: z.number().int(), chapter: z.number().int(), verse: z.number().int() }), (a) => {
    const rows = db().prepare("SELECT * FROM cross_reference WHERE book = ? AND chapter = ? AND verse = ? ORDER BY votes DESC LIMIT 30").all(a.book, a.chapter, a.verse) as { to_book: number; to_chapter: number; to_vstart: number; to_vend: number }[];
    return rows.map((r) => ({ ref: { book: r.to_book, chapter: r.to_chapter, vStart: r.to_vstart, vEnd: r.to_vend }, verses: versesForRef(a.translationId, { book: r.to_book, chapter: r.to_chapter, vStart: r.to_vstart, vEnd: r.to_vend }) }));
  });
  rpc("scripture.xrefCount", z.undefined(), () => (db().prepare("SELECT COUNT(*) AS n FROM cross_reference").get() as { n: number }).n);

  // Annotations (bookmarks, highlights, notes) for verses and library chunks
  const annSchema = z.object({ targetType: z.enum(["verse", "chunk"]), targetRef: z.string().max(200), kind: z.enum(["bookmark", "highlight", "note"]), color: z.string().max(20).optional(), body: z.string().max(20000).optional() });
  rpc("ann.list", z.object({ targetType: z.enum(["verse", "chunk"]), prefix: z.string().optional(), kind: z.enum(["bookmark", "highlight", "note"]).optional() }), ({ targetType, prefix, kind }) =>
    db().prepare(`SELECT id, target_ref AS targetRef, kind, color, body, created_at AS createdAt FROM annotation WHERE target_type = ? ${prefix ? "AND target_ref LIKE ? || '%'" : ""} ${kind ? "AND kind = ?" : ""} ORDER BY id DESC`).all(...[targetType, prefix, kind].filter((x) => x !== undefined)));
  rpc("ann.set", annSchema, (a) => {
    // One bookmark/highlight per target; notes may repeat.
    if (a.kind !== "note") db().prepare("DELETE FROM annotation WHERE target_type = ? AND target_ref = ? AND kind = ?").run(a.targetType, a.targetRef, a.kind);
    return Number(db().prepare("INSERT INTO annotation (target_type, target_ref, kind, color, body) VALUES (?,?,?,?,?)").run(a.targetType, a.targetRef, a.kind, a.color ?? null, a.body ?? null).lastInsertRowid);
  });
  rpc("ann.update", z.object({ id: z.number().int(), body: z.string().max(20000) }), ({ id, body }) => { db().prepare("UPDATE annotation SET body = ? WHERE id = ? AND kind = 'note'").run(body, id); });
  rpc("ann.delete", z.object({ id: z.number().int() }), ({ id }) => { db().prepare("DELETE FROM annotation WHERE id = ?").run(id); });

  // Reading history & plans
  rpc("history.mark", z.object({ book: z.number().int(), chapter: z.number().int() }), ({ book, chapter }) => {
    db().prepare("INSERT INTO reading_history (book, chapter) VALUES (?, ?)").run(book, chapter);
    logPractice("scripture", 0, `${BOOKS[book - 1].name} ${chapter}`);
  });
  rpc("history.recent", z.object({ limit: z.number().int().default(10) }), ({ limit }) =>
    db().prepare("SELECT book, chapter, MAX(read_at) AS readAt FROM reading_history GROUP BY book, chapter ORDER BY readAt DESC LIMIT ?").all(limit));

  const PLANS: Record<string, { name: string; books: number[]; days: number }> = {
    "bible-365": { name: "Whole Bible in a year", books: BOOKS.map((b) => b.id), days: 365 },
    "nt-90": { name: "New Testament in 90 days", books: BOOKS.filter((b) => b.testament === "NT").map((b) => b.id), days: 90 },
    "gospels-30": { name: "The four Gospels in 30 days", books: [40, 41, 42, 43], days: 30 },
    "psalms-30": { name: "Psalms in 30 days", books: [19], days: 30 },
    "proverbs-31": { name: "Proverbs in 31 days", books: [20], days: 31 },
  };
  rpc("plan.templates", z.undefined(), () => Object.entries(PLANS).map(([id, p]) => ({ id, name: p.name, days: p.days })));
  rpc("plan.create", z.object({ template: z.string() }), ({ template }) => {
    const t = PLANS[template];
    if (!t) throw new Error("Unknown plan");
    const chapters = t.books.flatMap((b) => Array.from({ length: BOOKS[b - 1].chapters }, (_, i) => ({ book: b, chapter: i + 1 })));
    const days = Array.from({ length: t.days }, (_, i) => chapters.slice(Math.floor((i * chapters.length) / t.days), Math.floor(((i + 1) * chapters.length) / t.days)));
    return Number(db().prepare("INSERT INTO reading_plan (name, days) VALUES (?, ?)").run(t.name, JSON.stringify(days)).lastInsertRowid);
  });
  rpc("plan.list", z.undefined(), () => (db().prepare("SELECT id, name, days, start_date AS startDate FROM reading_plan ORDER BY id DESC").all() as { id: number; name: string; days: string; startDate: string }[]).map((p) => ({
    id: p.id, name: p.name, startDate: p.startDate, days: JSON.parse(p.days) as { book: number; chapter: number }[][],
    done: (db().prepare("SELECT day_index FROM reading_plan_progress WHERE plan_id = ?").all(p.id) as { day_index: number }[]).map((r) => r.day_index),
  })));
  rpc("plan.toggle", z.object({ planId: z.number().int(), day: z.number().int() }), ({ planId, day }) => {
    const has = db().prepare("SELECT 1 FROM reading_plan_progress WHERE plan_id = ? AND day_index = ?").get(planId, day);
    if (has) db().prepare("DELETE FROM reading_plan_progress WHERE plan_id = ? AND day_index = ?").run(planId, day);
    else { db().prepare("INSERT INTO reading_plan_progress (plan_id, day_index) VALUES (?, ?)").run(planId, day); logPractice("scripture", 0, `Plan ${planId} day ${day + 1}`); }
  });
  rpc("plan.delete", z.object({ id: z.number().int() }), ({ id }) => { db().prepare("DELETE FROM reading_plan WHERE id = ?").run(id); });

  // Original-language lexicon (user-imported, properly licensed data only)
  const lexEntry = z.object({ strongs: z.string(), language: z.enum(["hebrew", "greek", "aramaic"]), lemma: z.string(), transliteration: z.string().optional(), pronunciation: z.string().optional(), definition: z.string(), derivation: z.string().optional() });
  rpc("lexicon.import", z.undefined(), async () => {
    const [f] = await pickFiles("Import lexicon (.json)", ["json"]);
    if (!f) return 0;
    const j = z.object({ source: z.string().min(1), license: z.string().min(1), entries: z.array(lexEntry) }).parse(JSON.parse(fs.readFileSync(f, "utf8")));
    const ins = db().prepare("INSERT OR REPLACE INTO lexicon_entry (strongs, language, lemma, transliteration, pronunciation, definition, derivation, source, license) VALUES (?,?,?,?,?,?,?,?,?)");
    db().transaction(() => { for (const e of j.entries) ins.run(e.strongs, e.language, e.lemma, e.transliteration ?? null, e.pronunciation ?? null, e.definition, e.derivation ?? null, j.source, j.license); })();
    return j.entries.length;
  });
  rpc("lexicon.search", z.object({ q: z.string().max(100), language: z.enum(["hebrew", "greek", "aramaic"]).optional() }), ({ q, language }) =>
    db().prepare(`SELECT * FROM lexicon_entry WHERE (strongs LIKE ? OR lemma LIKE ? OR transliteration LIKE ? OR definition LIKE ?) ${language ? "AND language = ?" : ""} ORDER BY strongs LIMIT 60`)
      .all(...[`${q}%`, `%${q}%`, `%${q}%`, `%${q}%`, language].filter((x) => x !== undefined)));
  rpc("lexicon.count", z.undefined(), () => (db().prepare("SELECT COUNT(*) AS n FROM lexicon_entry").get() as { n: number }).n);
}

/** Shared by the file-dialog importer and the test-only hook. */
export function importBibleFile(f: string): number {
  const raw = fs.readFileSync(f, "utf8");
  return insertBible(f.toLowerCase().endsWith(".json") ? parseBibleJson(raw) : parseBibleTsv(raw, f));
}
