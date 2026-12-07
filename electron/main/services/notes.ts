import { BrowserWindow } from "electron";
import { z } from "zod";
import { openDatabase } from "../database";
import { saveFile } from "../filesystem";
import { rpc } from "../rpc";
import { getAllSettings } from "../database";
import { BOOKS } from "../../shared/bible";

const db = () => openDatabase();
const id = z.object({ id: z.number().int() });

const parseNote = (n: { tags: string } & Record<string, unknown>) => ({ ...n, tags: JSON.parse(n.tags) as string[] });

export function registerNotesRpc(): void {
  rpc("note.save", z.object({ id: z.number().int().optional(), title: z.string().min(1).max(300), body: z.string().max(500000), tags: z.array(z.string().max(40)).max(30), collectionId: z.number().int().nullable() }), (a) => {
    if (a.id) { db().prepare("UPDATE note SET title=?, body=?, tags=?, collection_id=?, updated_at=datetime('now') WHERE id=?").run(a.title, a.body, JSON.stringify(a.tags), a.collectionId, a.id); return a.id; }
    return Number(db().prepare("INSERT INTO note (title, body, tags, collection_id) VALUES (?,?,?,?)").run(a.title, a.body, JSON.stringify(a.tags), a.collectionId).lastInsertRowid);
  });
  rpc("note.list", z.object({ q: z.string().max(200).optional(), tag: z.string().optional(), collectionId: z.number().int().optional() }), ({ q, tag, collectionId }) => {
    const words = (q?.match(/[\p{L}\p{N}']+/gu) ?? []).map((w) => `("${w}" OR "${w}"*)`).join(" AND ");
    const where: string[] = []; const args: unknown[] = [];
    if (words) { where.push("n.id IN (SELECT rowid FROM note_fts WHERE note_fts MATCH ?)"); args.push(words); }
    if (tag) { where.push("n.tags LIKE ?"); args.push(`%"${tag}"%`); }
    if (collectionId) { where.push("n.collection_id = ?"); args.push(collectionId); }
    return (db().prepare(`SELECT n.id, n.title, substr(n.body, 1, 160) AS preview, n.tags, n.collection_id AS collectionId, n.updated_at AS updatedAt FROM note n ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY n.updated_at DESC LIMIT 300`).all(...args) as ({ tags: string } & Record<string, unknown>)[]).map(parseNote);
  });
  rpc("note.get", id, ({ id }) => {
    const n = db().prepare("SELECT id, title, body, tags, collection_id AS collectionId, created_at AS createdAt, updated_at AS updatedAt FROM note WHERE id = ?").get(id) as ({ tags: string; title: string } & Record<string, unknown>) | undefined;
    if (!n) throw new Error("Note not found");
    const backlinks = db().prepare("SELECT id, title FROM note WHERE id != ? AND body LIKE ?").all(id, `%[[${n.title}]]%`);
    return { ...parseNote(n), backlinks };
  });
  rpc("note.byTitle", z.object({ title: z.string() }), ({ title }) => db().prepare("SELECT id FROM note WHERE title = ? COLLATE NOCASE").get(title) ?? null);
  rpc("note.delete", id, ({ id }) => { db().prepare("DELETE FROM note WHERE id = ?").run(id); });
  rpc("note.tags", z.undefined(), () => {
    const set = new Set<string>();
    for (const r of db().prepare("SELECT tags FROM note").all() as { tags: string }[]) (JSON.parse(r.tags) as string[]).forEach((t) => set.add(t));
    return [...set].sort();
  });
  rpc("collection.list", z.undefined(), () => db().prepare("SELECT id, name, (SELECT COUNT(*) FROM note WHERE collection_id = collection.id) AS n FROM collection ORDER BY name").all());
  rpc("collection.create", z.object({ name: z.string().min(1).max(80) }), ({ name }) => Number(db().prepare("INSERT OR IGNORE INTO collection (name) VALUES (?)").run(name).lastInsertRowid));
  rpc("collection.delete", id, ({ id }) => { db().prepare("DELETE FROM collection WHERE id = ?").run(id); });

  const cit = z.object({ key: z.string().regex(/^[A-Za-z0-9_-]{1,40}$/), author: z.string().max(200).optional(), title: z.string().min(1).max(300), year: z.string().max(10).optional(), publisher: z.string().max(200).optional(), pages: z.string().max(40).optional(), note: z.string().max(1000).optional() });
  rpc("citation.save", cit, (a) => { db().prepare("INSERT INTO citation (key, author, title, year, publisher, pages, note) VALUES (?,?,?,?,?,?,?) ON CONFLICT(key) DO UPDATE SET author=excluded.author, title=excluded.title, year=excluded.year, publisher=excluded.publisher, pages=excluded.pages, note=excluded.note").run(a.key, a.author ?? null, a.title, a.year ?? null, a.publisher ?? null, a.pages ?? null, a.note ?? null); });
  rpc("citation.list", z.undefined(), () => db().prepare("SELECT * FROM citation ORDER BY key").all());
  rpc("citation.delete", id, ({ id }) => { db().prepare("DELETE FROM citation WHERE id = ?").run(id); });

  // ---- Export ----
  rpc("export.text", z.object({ name: z.string().max(100), ext: z.enum(["md", "html"]), content: z.string().max(10_000_000) }), ({ name, ext, content }) => saveFile(`${name.replace(/[^\w .-]/g, "_")}.${ext}`, ext, content));
  rpc("export.pdf", z.object({ name: z.string().max(100), html: z.string().max(10_000_000) }), async ({ name, html }) => {
    // Render in a hidden, script-disabled window; network is blocked by the session policy.
    const w = new BrowserWindow({ show: false, webPreferences: { javascript: false, sandbox: true, contextIsolation: true } });
    try {
      await w.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
      const pdf = await w.webContents.printToPDF({ pageSize: "A4", printBackground: false });
      return saveFile(`${name.replace(/[^\w .-]/g, "_")}.pdf`, "pdf", pdf);
    } finally { w.destroy(); }
  });

  // ---- Global search ----
  rpc("search.global", z.object({ q: z.string().min(2).max(200) }), ({ q }) => {
    const words = q.match(/[\p{L}\p{N}']+/gu) ?? [];
    if (!words.length) return [];
    const fts = words.map((w) => `("${w}" OR "${w}"*)`).join(" AND ");
    const out: { kind: string; title: string; snippet: string; route: string; ref?: string; id?: number; idx?: number }[] = [];
    const tid = getAllSettings().defaultTranslation;
    if (tid) for (const r of db().prepare("SELECT v.book, v.chapter, v.verse, snippet(bible_verse_fts, 0, '', '', '…', 16) AS s FROM bible_verse_fts JOIN bible_verse v ON v.id = bible_verse_fts.rowid WHERE bible_verse_fts MATCH ? AND v.translation_id = ? ORDER BY rank LIMIT 5").all(fts, tid) as { book: number; chapter: number; verse: number; s: string }[]) out.push({ kind: "Scripture", title: `${BOOKS[r.book - 1].name} ${r.chapter}:${r.verse}`, snippet: r.s, route: "/scripture/", ref: `${BOOKS[r.book - 1].name} ${r.chapter}:${r.verse}` });
    for (const r of db().prepare("SELECT n.id, n.title, snippet(note_fts, 1, '', '', '…', 12) AS s FROM note_fts JOIN note n ON n.id = note_fts.rowid WHERE note_fts MATCH ? ORDER BY rank LIMIT 5").all(fts) as { id: number; title: string; s: string }[]) out.push({ kind: "Note", title: r.title, snippet: r.s, route: "/notebook/", id: r.id });
    for (const r of db().prepare("SELECT c.doc_id AS docId, c.idx, d.title, snippet(library_chunk_fts, 0, '', '', '…', 12) AS s FROM library_chunk_fts f JOIN library_chunk c ON c.id = f.rowid JOIN library_document d ON d.id = c.doc_id WHERE library_chunk_fts MATCH ? ORDER BY rank LIMIT 5").all(fts) as { docId: number; idx: number; title: string; s: string }[]) out.push({ kind: "Library", title: r.title, snippet: r.s, route: "/library/", id: r.docId, idx: r.idx });
    for (const r of db().prepare("SELECT c.id AS courseId, l.idx, l.title FROM lesson l JOIN course c ON c.id = l.course_id WHERE l.title LIKE ? OR l.body_md LIKE ? LIMIT 5").all(`%${q}%`, `%${q}%`) as { courseId: number; idx: number; title: string }[]) out.push({ kind: "Lesson", title: r.title, snippet: "", route: "/academy/", id: r.courseId });
    return out;
  });
}
