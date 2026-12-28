import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import { app } from "electron";
import { z } from "zod";
import { HYMNS, HYMN_COLLECTIONS, HYMN_LICENSE } from "../../../shared/hymns";
import { VOICES } from "../../../shared/pulpit";
import { openDatabase } from "../../database";
import { pickFiles } from "../../filesystem";
import { rpc } from "../../rpc";
import { hymnDir, mediaUrl, pulpitDir } from "./tts";

const db = () => openDatabase();
/** Public-domain tunes (Open Hymnal Project MIDI) shipped as resources/hymn-midi/<slug>.mid; the renderer turns them into audio. */
const tuneFile = (slug: string | null) => (slug && /^[a-z0-9-]+$/.test(slug) ? path.join(app.isPackaged ? path.join(process.resourcesPath, "resources") : path.resolve(__dirname, "../../resources"), "hymn-midi", `${slug}.mid`) : null);
const hasTune = (slug: string | null) => { const f = tuneFile(slug); return !!f && fs.existsSync(f); };
const AUDIO_EXT = ["mp3", "ogg", "oga", "opus", "wav", "flac", "m4a", "aac"];

/** Idempotent: inserts missing bundled hymns/collections/voices, never overwrites a user's favorites, audio or edits. */
export function seedHymns(): void {
  const d = db();
  d.transaction(() => {
    HYMN_COLLECTIONS.forEach((c, i) => d.prepare("INSERT INTO hymn_collection (id, name, sort) VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET name = excluded.name, sort = excluded.sort").run(c.id, c.name, i));
    const ins = d.prepare("INSERT OR IGNORE INTO hymn (slug, title, author, year, collection_id, themes, lyrics, lyrics_license, bundled) VALUES (?,?,?,?,?,?,?,?,1)");
    for (const h of HYMNS) ins.run(h.slug, h.title, h.author, h.year, h.collection, h.themes, h.lyrics, HYMN_LICENSE);
    VOICES.forEach((v, i) => d.prepare("INSERT INTO pastor_voice (id, name, gender, description, model, length_scale, sort) VALUES (?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name, description=excluded.description, model=excluded.model, length_scale=excluded.length_scale").run(v.id, v.name, v.gender, v.description, v.model, v.lengthScale, i));
  })();
}

interface Row { id: number; slug: string | null; title: string; author: string; year: number | null; collection_id: string | null; themes: string; lyrics: string; lyrics_license: string; audio_path: string | null; artist: string; album: string; duration_sec: number; audio_license: string; favorite: number; bundled: number }
export const hymnOut = (r: Row) => ({
  id: r.id, slug: r.slug, title: r.title, author: r.author, year: r.year, collection: r.collection_id, themes: r.themes, lyrics: r.lyrics, lyricsLicense: r.lyrics_license,
  audioUrl: r.audio_path && fs.existsSync(path.join(hymnDir(), r.audio_path)) ? mediaUrl(path.join("hymns", r.audio_path)) : null,
  artist: r.artist, album: r.album, durationSec: r.duration_sec, audioLicense: r.audio_license, favorite: !!r.favorite, bundled: !!r.bundled, hasTune: hasTune(r.slug),
});
export const hymnById = (id: number) => { const r = db().prepare("SELECT * FROM hymn WHERE id = ?").get(id) as Row | undefined; return r ? hymnOut(r) : null; };

/** Ranks the catalogue for a subject by keyword overlap; used when Qwen's recommendation is unavailable. */
export function suggestHymns(text: string, preferredSlugs: string[] = [], n = 3): number[] {
  const words = new Set((text.toLowerCase().match(/[a-z]{4,}/g) ?? []));
  const rows = db().prepare("SELECT id, slug, themes, title FROM hymn").all() as { id: number; slug: string | null; themes: string; title: string }[];
  return rows.map((r) => ({ id: r.id, s: (preferredSlugs.includes(r.slug ?? "") ? 10 - preferredSlugs.indexOf(r.slug ?? "") : 0) + r.themes.split(/\s+/).filter((t) => words.has(t)).length }))
    .filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, n).map((x) => x.id);
}

const probeDuration = (file: string) => new Promise<number>((res) => execFile("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file], { timeout: 15000 }, (e, so) => res(e ? 0 : Math.round(parseFloat(so) || 0))));

async function importAudio(file: string, hymnId?: number): Promise<number> {
  const ext = path.extname(file).slice(1).toLowerCase();
  if (!AUDIO_EXT.includes(ext)) throw new Error(`Unsupported audio type .${ext}`);
  const dest = `${crypto.randomUUID()}.${ext}`;
  fs.copyFileSync(file, path.join(hymnDir(), dest));
  const dur = await probeDuration(path.join(hymnDir(), dest));
  if (hymnId) {
    const old = db().prepare("SELECT audio_path FROM hymn WHERE id = ?").get(hymnId) as { audio_path: string | null } | undefined;
    if (old?.audio_path) fs.rmSync(path.join(hymnDir(), old.audio_path), { force: true });
    db().prepare("UPDATE hymn SET audio_path = ?, duration_sec = ? WHERE id = ?").run(dest, dur, hymnId);
    return hymnId;
  }
  const title = path.basename(file, path.extname(file)).replace(/[_]+/g, " ").replace(/^\d+[\s.-]+/, "").trim() || "Untitled hymn";
  return Number(db().prepare("INSERT INTO hymn (title, collection_id, audio_path, duration_sec) VALUES (?, 'traditional', ?, ?)").run(title, dest, dur).lastInsertRowid);
}

const pid = z.object({ id: z.number().int() });

export function registerHymnRpc(): void {
  rpc("hymn.collections", z.undefined(), () => (db().prepare("SELECT c.id, c.name, (SELECT COUNT(*) FROM hymn h WHERE h.collection_id = c.id) AS n FROM hymn_collection c ORDER BY c.sort").all()));
  rpc("hymn.list", z.object({ collection: z.string().optional(), q: z.string().max(100).optional(), favorites: z.boolean().optional(), withAudio: z.boolean().optional() }), (a) => {
    const where: string[] = [], args: unknown[] = [];
    if (a.collection) { where.push("collection_id = ?"); args.push(a.collection); }
    if (a.favorites) where.push("favorite = 1");
    if (a.withAudio) where.push("audio_path IS NOT NULL");
    if (a.q?.trim()) { where.push("(title LIKE ? OR lyrics LIKE ? OR author LIKE ? OR themes LIKE ? OR artist LIKE ?)"); const l = `%${a.q.trim()}%`; args.push(l, l, l, l, l); }
    return (db().prepare(`SELECT * FROM hymn ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY title`).all(...args) as Row[]).map(hymnOut);
  });
  rpc("hymn.tune", z.object({ slug: z.string().max(80) }), ({ slug }) => { const f = tuneFile(slug); return f && fs.existsSync(f) ? fs.readFileSync(f).toString("base64") : null; });
  rpc("hymn.get", pid, ({ id }) => hymnById(id));
  rpc("hymn.import", z.undefined(), async () => {
    const files = await pickFiles("Import hymn recordings", AUDIO_EXT, true);
    const ids: number[] = [];
    for (const f of files) ids.push(await importAudio(f));
    return ids;
  });
  rpc("hymn.attachAudio", pid, async ({ id }) => { const [f] = await pickFiles("Choose a recording for this hymn", AUDIO_EXT); if (!f) return false; await importAudio(f, id); return true; });
  rpc("hymn.removeAudio", pid, ({ id }) => {
    const r = db().prepare("SELECT audio_path, bundled FROM hymn WHERE id = ?").get(id) as { audio_path: string | null; bundled: number } | undefined;
    if (r?.audio_path) fs.rmSync(path.join(hymnDir(), r.audio_path), { force: true });
    db().prepare("UPDATE hymn SET audio_path = NULL, duration_sec = 0 WHERE id = ?").run(id);
  });
  rpc("hymn.update", z.object({ id: z.number().int(), title: z.string().min(1).max(200).optional(), author: z.string().max(200).optional(), artist: z.string().max(200).optional(), album: z.string().max(200).optional(), collection: z.string().optional(), lyrics: z.string().max(20000).optional(), audioLicense: z.string().max(300).optional(), favorite: z.boolean().optional() }), (a) => {
    const map: Record<string, string> = { title: "title", author: "author", artist: "artist", album: "album", collection: "collection_id", lyrics: "lyrics", audioLicense: "audio_license" };
    for (const [k, col] of Object.entries(map)) if ((a as Record<string, unknown>)[k] !== undefined) db().prepare(`UPDATE hymn SET ${col} = ? WHERE id = ?`).run((a as Record<string, unknown>)[k], a.id);
    if (a.favorite !== undefined) db().prepare("UPDATE hymn SET favorite = ? WHERE id = ?").run(a.favorite ? 1 : 0, a.id);
  });
  rpc("hymn.delete", pid, ({ id }) => {
    const r = db().prepare("SELECT audio_path, bundled FROM hymn WHERE id = ?").get(id) as { audio_path: string | null; bundled: number } | undefined;
    if (!r) return;
    if (r.bundled) throw new Error("Bundled hymns cannot be deleted; remove the audio instead.");
    if (r.audio_path) fs.rmSync(path.join(hymnDir(), r.audio_path), { force: true });
    db().prepare("DELETE FROM hymn WHERE id = ?").run(id);
  });
  rpc("hymn.played", z.object({ id: z.number().int(), seconds: z.number().int().min(0).max(36000) }), ({ id, seconds }) => { db().prepare("INSERT INTO playback_history (kind, hymn_id, seconds) VALUES ('hymn', ?, ?)").run(id, seconds); });
  rpc("hymn.recent", z.undefined(), () => (db().prepare("SELECT h.*, MAX(p.at) AS last FROM playback_history p JOIN hymn h ON h.id = p.hymn_id WHERE p.kind = 'hymn' GROUP BY h.id ORDER BY MAX(p.id) DESC LIMIT 12").all() as Row[]).map(hymnOut));

  rpc("playlist.list", z.undefined(), () => (db().prepare("SELECT id, name FROM hymn_playlist ORDER BY id").all() as { id: number; name: string }[]).map((p) => ({
    ...p, hymns: (db().prepare("SELECT h.* FROM hymn_playlist_item i JOIN hymn h ON h.id = i.hymn_id WHERE i.playlist_id = ? ORDER BY i.pos").all(p.id) as Row[]).map(hymnOut),
  })));
  rpc("playlist.create", z.object({ name: z.string().trim().min(1).max(100) }), ({ name }) => Number(db().prepare("INSERT INTO hymn_playlist (name) VALUES (?)").run(name).lastInsertRowid));
  rpc("playlist.delete", pid, ({ id }) => { db().prepare("DELETE FROM hymn_playlist WHERE id = ?").run(id); });
  rpc("playlist.add", z.object({ playlistId: z.number().int(), hymnId: z.number().int() }), ({ playlistId, hymnId }) => {
    const pos = (db().prepare("SELECT COALESCE(MAX(pos), -1) + 1 AS p FROM hymn_playlist_item WHERE playlist_id = ?").get(playlistId) as { p: number }).p;
    db().prepare("INSERT OR IGNORE INTO hymn_playlist_item (playlist_id, hymn_id, pos) VALUES (?,?,?)").run(playlistId, hymnId, pos);
  });
  rpc("playlist.remove", z.object({ playlistId: z.number().int(), hymnId: z.number().int() }), ({ playlistId, hymnId }) => { db().prepare("DELETE FROM hymn_playlist_item WHERE playlist_id = ? AND hymn_id = ?").run(playlistId, hymnId); });
}

export { pulpitDir };
