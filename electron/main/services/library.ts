import fs from "node:fs";
import path from "node:path";
import { unzipSync, strFromU8 } from "fflate";
import { z } from "zod";
import * as ollama from "../ai-runtime/runtime";
import { getAllSettings, openDatabase } from "../database";
import { pickFiles } from "../filesystem";
import { emit, rpc } from "../rpc";

const db = () => openDatabase();
export const CATEGORIES = ["Biblical Studies", "Systematic Theology", "Church History", "Christian Philosophy", "Spiritual Formation", "Biblical commentaries", "Theological books", "Church history", "Biblical dictionaries", "Christian philosophy", "Academic theology", "Spiritual formation", "Biblical language resources"] as const;

interface Section { page: number | null; text: string }
interface Parsed { title: string; author: string | null; format: string; sections: Section[] }

const decodeEntities = (s: string) =>
  s.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
const htmlToText = (h: string) => decodeEntities(h.replace(/<(script|style)[\s\S]*?<\/\1>/gi, "").replace(/<\/(p|div|h\d|li|tr|br|blockquote)>|<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "")).replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n\n").trim();

function parseEpub(buf: Buffer): Parsed {
  // Only read small text members: guards against zip bombs and binary payloads.
  const files = unzipSync(new Uint8Array(buf), { filter: (f) => f.originalSize < 30 * 1024 * 1024 && /\.(x?html?|opf|xml|ncx)$/i.test(f.name) });
  const get = (name: string) => (files[name] ? strFromU8(files[name]) : null);
  const container = get("META-INF/container.xml");
  const opfPath = container?.match(/full-path="([^"]+)"/)?.[1];
  const opf = opfPath ? get(opfPath) : null;
  if (!opfPath || !opf) throw new Error("Not a valid EPUB (missing package file)");
  const dir = path.posix.dirname(opfPath);
  const manifest = new Map<string, string>();
  for (const m of opf.matchAll(/<item\b[^>]*>/g)) {
    const id = m[0].match(/\bid="([^"]+)"/)?.[1], href = m[0].match(/\bhref="([^"]+)"/)?.[1];
    if (id && href) manifest.set(id, decodeURIComponent(href));
  }
  const sections: Section[] = [];
  for (const m of opf.matchAll(/<itemref\b[^>]*idref="([^"]+)"/g)) {
    const href = manifest.get(m[1]);
    const html = href ? get(path.posix.normalize(path.posix.join(dir, href))) : null;
    const text = html ? htmlToText(html) : "";
    if (text.length > 40) sections.push({ page: sections.length + 1, text });
  }
  if (!sections.length) throw new Error("EPUB contained no readable text (DRM-protected?)");
  const title = decodeEntities(opf.match(/<dc:title[^>]*>([\s\S]*?)<\/dc:title>/i)?.[1] ?? "Untitled").trim();
  const author = opf.match(/<dc:creator[^>]*>([\s\S]*?)<\/dc:creator>/i)?.[1];
  return { title, author: author ? decodeEntities(author).trim() : null, format: "epub", sections };
}

async function parsePdf(buf: Buffer, file: string): Promise<Parsed> {
  const { PDFParse } = await import("pdf-parse");
  const parser = new PDFParse({ data: new Uint8Array(buf) });
  try {
    const r = await parser.getText();
    const sections = r.pages.map((p: { num: number; text: string }) => ({ page: p.num, text: p.text.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim() })).filter((p: Section) => p.text.length > 20);
    if (!sections.length) throw new Error("No selectable text in this PDF (scanned image PDFs need OCR first)");
    return { title: path.basename(file, ".pdf"), author: null, format: "pdf", sections };
  } finally { await parser.destroy().catch(() => {}); }
}

export function chunk(sections: Section[], target = 1100): { page: number | null; text: string }[] {
  const out: { page: number | null; text: string }[] = [];
  for (const s of sections) {
    let cur = "";
    for (const para of s.text.split(/\n{2,}/)) {
      for (const piece of para.length > target * 1.5 ? para.match(new RegExp(`[\\s\\S]{1,${target}}(?:\\s|$)`, "g")) ?? [para] : [para]) {
        if (cur && cur.length + piece.length > target) { out.push({ page: s.page, text: cur.trim() }); cur = ""; }
        cur += (cur ? "\n\n" : "") + piece;
      }
    }
    if (cur.trim()) out.push({ page: s.page, text: cur.trim() });
  }
  return out;
}

export async function importFile(file: string, category: string): Promise<number> {
  const ext = path.extname(file).toLowerCase();
  const buf = fs.readFileSync(file);
  emit("library:import", { file: path.basename(file), stage: "parsing" });
  let parsed: Parsed;
  if (ext === ".epub") parsed = parseEpub(buf);
  else if (ext === ".pdf") parsed = await parsePdf(buf, file);
  else if (ext === ".txt" || ext === ".md" || ext === ".markdown") {
    const text = buf.toString("utf8");
    parsed = { title: text.match(/^#\s+(.+)$/m)?.[1] ?? path.basename(file, ext), author: null, format: ext === ".txt" ? "txt" : "md", sections: [{ page: null, text }] };
  } else throw new Error(`Unsupported file type ${ext}`);

  const chunks = chunk(parsed.sections);
  const d = db();
  const docId = d.transaction(() => {
    const id = Number(d.prepare("INSERT INTO library_document (title, author, category, format, pages, chunk_count) VALUES (?,?,?,?,?,?)").run(parsed.title, parsed.author, category, parsed.format, parsed.sections.length, chunks.length).lastInsertRowid);
    const ins = d.prepare("INSERT INTO library_chunk (doc_id, idx, page, text) VALUES (?,?,?,?)");
    chunks.forEach((c, i) => ins.run(id, i, c.page, c.text));
    return id;
  })();
  emit("library:import", { file: path.basename(file), stage: "done", docId });
  void embedPending();
  return docId;
}

// ---------- Embeddings & retrieval ----------
let embedding = false;
const toBlob = (v: number[]) => Buffer.from(new Float32Array(v).buffer);
const fromBlob = (b: Buffer) => new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4);

/** Background indexing: embeds chunks that have no vector yet. Silent no-op when no embedding model is configured. */
export async function embedPending(): Promise<void> {
  const model = getAllSettings().aiEmbedModel;
  if (embedding || !model) return;
  embedding = true;
  try {
    for (;;) {
      const rows = db().prepare("SELECT id, doc_id, text FROM library_chunk WHERE embedding IS NULL LIMIT 16").all() as { id: number; doc_id: number; text: string }[];
      if (!rows.length) break;
      const vecs = await ollama.embed(model, rows.map((r) => r.text));
      db().transaction(() => rows.forEach((r, i) => {
        db().prepare("UPDATE library_chunk SET embedding = ? WHERE id = ?").run(toBlob(vecs[i]), r.id);
        db().prepare("UPDATE library_document SET embedded_count = embedded_count + 1 WHERE id = ?").run(r.doc_id);
      }))();
      const left = (db().prepare("SELECT COUNT(*) AS n FROM library_chunk WHERE embedding IS NULL").get() as { n: number }).n;
      emit("library:embed", { remaining: left });
    }
  } catch (e) {
    emit("library:embed", { error: e instanceof Error ? e.message : String(e) });
  } finally { embedding = false; }
}

const cosine = (a: Float32Array, b: Float32Array) => { let d = 0, na = 0, nb = 0; for (let i = 0; i < a.length; i++) { d += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; } return d / (Math.sqrt(na * nb) || 1); };

export interface Hit { id: number; idx: number; docId: number; title: string; page: number | null; format: string; text: string; via: string }

export async function retrieve(query: string, docIds: number[] | null, k = 6): Promise<Hit[]> {
  const words = query.match(/[\p{L}\p{N}']+/gu) ?? [];
  const scope = docIds?.length ? `AND c.doc_id IN (${docIds.map(Number).join(",")})` : "";
  const lexical = words.length
    ? (db().prepare(`SELECT c.id FROM library_chunk_fts f JOIN library_chunk c ON c.id = f.rowid WHERE library_chunk_fts MATCH ? ${scope} ORDER BY rank LIMIT 20`).all(words.map((w) => `"${w}"`).join(" OR ")) as { id: number }[]).map((r) => r.id)
    : [];
  let semantic: number[] = [];
  const model = getAllSettings().aiEmbedModel;
  if (model) {
    try {
      const [q] = await ollama.embed(model, [query]);
      const qv = new Float32Array(q);
      const rows = db().prepare(`SELECT c.id, c.embedding FROM library_chunk c WHERE c.embedding IS NOT NULL ${scope}`).all() as { id: number; embedding: Buffer }[];
      semantic = rows.map((r) => ({ id: r.id, s: cosine(qv, fromBlob(r.embedding)) })).sort((a, b) => b.s - a.s).slice(0, 20).map((r) => r.id);
    } catch { /* embedding runtime unavailable: fall back to keyword retrieval */ }
  }
  // Reciprocal-rank fusion of keyword and semantic rankings.
  const score = new Map<number, number>();
  const via = new Map<number, Set<string>>();
  [["keyword", lexical], ["semantic", semantic]].forEach(([name, ids]) => (ids as number[]).forEach((id, rank) => {
    score.set(id, (score.get(id) ?? 0) + 1 / (60 + rank));
    (via.get(id) ?? via.set(id, new Set()).get(id)!).add(name as string);
  }));
  const top = [...score.entries()].sort((a, b) => b[1] - a[1]).slice(0, k).map(([id]) => id);
  return top.map((id) => {
    const r = db().prepare("SELECT c.id, c.idx, c.doc_id AS docId, c.page, c.text, d.title, d.format FROM library_chunk c JOIN library_document d ON d.id = c.doc_id WHERE c.id = ?").get(id) as Omit<Hit, "via">;
    return { ...r, via: [...(via.get(id) ?? [])].join("+") };
  });
}

export function registerLibraryRpc(): void {
  rpc("library.categories", z.undefined(), () => CATEGORIES);
  rpc("library.import", z.object({ category: z.string().default("Theological books") }), async ({ category }) => {
    const files = await pickFiles("Import documents", ["epub", "pdf", "txt", "md", "markdown"], true);
    const results: { file: string; docId?: number; error?: string }[] = [];
    for (const f of files) {
      try { results.push({ file: path.basename(f), docId: await importFile(f, category) }); }
      catch (e) { results.push({ file: path.basename(f), error: e instanceof Error ? e.message : String(e) }); }
    }
    return results;
  });
  rpc("library.list", z.undefined(), () => db().prepare("SELECT id, title, author, category, format, pages, chunk_count AS chunks, embedded_count AS embedded, last_chunk AS lastChunk, imported_at AS importedAt, bundled_key IS NOT NULL AS bundled, provenance, license, last_opened_at AS lastOpenedAt FROM library_document ORDER BY id DESC").all());
  rpc("library.update", z.object({ id: z.number().int(), title: z.string().min(1).max(300), author: z.string().max(200).nullable(), category: z.string().max(80) }), (a) => { db().prepare("UPDATE library_document SET title=?, author=?, category=? WHERE id=?").run(a.title, a.author, a.category, a.id); });
  rpc("library.delete", z.object({ id: z.number().int() }), ({ id }) => { db().prepare("DELETE FROM library_document WHERE id = ?").run(id); });
  rpc("library.chunks", z.object({ docId: z.number().int(), offset: z.number().int().min(0), limit: z.number().int().min(1).max(100).default(20) }), ({ docId, offset, limit }) =>
    db().prepare("SELECT id, idx, page, text FROM library_chunk WHERE doc_id = ? AND idx >= ? ORDER BY idx LIMIT ?").all(docId, offset, limit));
  rpc("library.progress", z.object({ docId: z.number().int(), idx: z.number().int() }), ({ docId, idx }) => { db().prepare("UPDATE library_document SET last_chunk = ?, last_opened_at = datetime('now') WHERE id = ?").run(idx, docId); });
  rpc("library.search", z.object({ q: z.string().min(1).max(300), docIds: z.array(z.number().int()).optional() }), ({ q, docIds }) => retrieve(q, docIds ?? null, 12));
  rpc("library.retrieve", z.object({ q: z.string().min(1).max(2000), docIds: z.array(z.number().int()).optional(), k: z.number().int().min(1).max(12).default(6) }), ({ q, docIds, k }) => retrieve(q, docIds ?? null, k));
  rpc("library.embed", z.undefined(), () => { void embedPending(); });
}
