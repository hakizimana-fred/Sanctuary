import { app } from "electron";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { openDatabase } from "../database";
import { importCourse } from "./academy";
import { importFile } from "./library";
import { importBibleFile } from "./scripture";

/** Bundled content lives in resources/ (extraResources when packaged). */
export const resourcesDir = () => (app.isPackaged ? path.join(process.resourcesPath, "resources") : path.resolve(__dirname, "../../resources"));

/**
 * Idempotent first-run seeding of bundled content. Each step detects what already exists, so re-running never
 * duplicates rows and never touches user-authored data (notes, progress, journal, highlights).
 */
function seedBible(): void {
  const db = openDatabase();
  let row = db.prepare("SELECT id FROM bible_translation WHERE abbr = 'WEB'").get() as { id: number } | undefined;
  if (!row) {
    importBibleFile(path.join(resourcesDir(), "bible", "WEB.tsv"));
    row = db.prepare("SELECT id FROM bible_translation WHERE abbr = 'WEB'").get() as { id: number };
  }
  // Make the bundled complete Bible the default unless the user already chose a real (non-sample) translation.
  const cur = db.prepare("SELECT value FROM settings WHERE key = 'defaultTranslation'").get() as { value: string } | undefined;
  const curTr = cur ? (db.prepare("SELECT is_sample AS s FROM bible_translation WHERE id = ?").get(Number(cur.value)) as { s: number } | undefined) : undefined;
  if (!cur || !curTr || curTr.s === 1) db.prepare("INSERT INTO settings (key, value) VALUES ('defaultTranslation', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(String(row.id));
}

/**
 * Bundled courses: resources/courses/*.json (one course object or an array of them). A course is (re)installed only when its
 * content hash changed. A course the user imported themselves (no bundled hash) is never overwritten; progress, notes and
 * AI-generated quizzes/cards live in other tables/origins and survive updates.
 */
function seedCourses(): void {
  const db = openDatabase();
  const dir = path.join(resourcesDir(), "courses");
  if (!fs.existsSync(dir)) return;
  for (const f of fs.readdirSync(dir).filter((n) => n.endsWith(".json") && !n.startsWith("SAMPLE-")).sort()) {
    const parsed: Record<string, unknown> | Record<string, unknown>[] = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
    for (const c of Array.isArray(parsed) ? parsed : [parsed]) {
      try {
        const raw = JSON.stringify(c), hash = crypto.createHash("sha256").update(raw).digest("hex").slice(0, 16);
        const row = db.prepare("SELECT status, bundled_hash AS h FROM course WHERE slug = ?").get(String(c.slug)) as { status: string; h: string | null } | undefined;
        if (!row || row.h === hash || (row.status === "imported" && row.h === null)) continue;
        importCourse(raw, hash);
      } catch (e) { console.error(`[seed] course ${String(c.slug)} in ${f}:`, e); }
    }
  }
}

export function seedBundledContent(): void {
  for (const [name, step] of [["Bible", seedBible], ["Courses", seedCourses]] as const) {
    try { step(); } catch (e) { console.error(`[seed] ${name} failed:`, e); }
  }
}

/**
 * Bundled library: resources/theological-library/manifest.json lists public-domain texts. Each is imported once (keyed by
 * file name) so reading progress, bookmarks and notes survive restarts. Runs after the window is up because indexing large
 * books takes a few seconds; documents appear in the Library as they finish.
 */
export async function seedLibrary(): Promise<void> {
  const dir = path.join(resourcesDir(), "theological-library");
  const manifestPath = path.join(dir, "manifest.json");
  if (!fs.existsSync(manifestPath)) return;
  const db = openDatabase();
  const manifest: { file: string; title: string; author: string | null; translator: string | null; collection: string; license: string; provenance: string }[] = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  for (const m of manifest) {
    try {
      if (db.prepare("SELECT 1 FROM library_document WHERE bundled_key = ?").get(m.file)) continue;
      const id = await importFile(path.join(dir, m.file), m.collection);
      db.prepare("UPDATE library_document SET bundled_key = ?, title = ?, author = ?, provenance = ?, license = ? WHERE id = ?")
        .run(m.file, m.title, [m.author, m.translator ? `trans. ${m.translator}` : null].filter(Boolean).join(" · ") || null, m.provenance, m.license, id);
      await new Promise((r) => setTimeout(r, 0)); // yield so the UI stays responsive between books
    } catch (e) { console.error(`[seed] library ${m.file} failed:`, e); }
  }
}

/**
 * Bundled reference data for the Scripture Terminal: Strong's lexicon (Hebrew, Aramaic, Greek) and cross-references.
 * Each is installed only into an empty table, so anything a user imported themselves is never mixed with or replaced.
 */
export async function seedReferenceData(): Promise<void> {
  const db = openDatabase();
  const tick = () => new Promise((r) => setTimeout(r, 0));
  try {
    const lexPath = path.join(resourcesDir(), "lexicon", "strongs.json");
    if (fs.existsSync(lexPath) && (db.prepare("SELECT COUNT(*) AS n FROM lexicon_entry").get() as { n: number }).n === 0) {
      const j: { source: string; license: string; entries: { strongs: string; language: string; lemma: string; transliteration?: string; pronunciation?: string; definition: string; derivation?: string }[] } = JSON.parse(fs.readFileSync(lexPath, "utf8"));
      const ins = db.prepare("INSERT INTO lexicon_entry (strongs, language, lemma, transliteration, pronunciation, definition, derivation, source, license) VALUES (?,?,?,?,?,?,?,?,?)");
      db.transaction(() => { for (const e of j.entries) ins.run(e.strongs, e.language, e.lemma, e.transliteration ?? null, e.pronunciation ?? null, e.definition, e.derivation ?? null, j.source, j.license); })();
    }
  } catch (e) { console.error("[seed] lexicon failed:", e); }
  await tick();
  try {
    const xPath = path.join(resourcesDir(), "xrefs", "openbible.tsv");
    if (fs.existsSync(xPath) && (db.prepare("SELECT COUNT(*) AS n FROM cross_reference").get() as { n: number }).n === 0) {
      const ins = db.prepare("INSERT INTO cross_reference (book, chapter, verse, to_book, to_chapter, to_vstart, to_vend, votes) VALUES (?,?,?,?,?,?,?,?)");
      const lines = fs.readFileSync(xPath, "utf8").split("\n").filter(Boolean);
      for (let i = 0; i < lines.length; i += 50000) {
        db.transaction(() => { for (const l of lines.slice(i, i + 50000)) ins.run(...l.split("\t").map(Number)); })();
        await tick();
      }
    }
  } catch (e) { console.error("[seed] cross-references failed:", e); }
}
