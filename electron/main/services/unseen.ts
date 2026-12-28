import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { openDatabase } from "../database";
import { rpc } from "../rpc";
import { audioDir, audioHash, mediaUrl, renderSection } from "./pulpit/tts";
import { openStr, requireUnlocked, seal } from "./vault";

const db = () => openDatabase();
const entryId = z.string().min(1).max(80).regex(/^[a-z0-9-]+$/);
const id = z.object({ id: z.number().int() });

/**
 * THE UNSEEN stores only the reader's own layer (bookmarks, reflections, collections). The research content is
 * bundled with the app so it is versioned with its citations and can never be altered by a database edit.
 */
export function registerUnseenRpc(): void {
  rpc("unseen.bookmarks", z.undefined(), () => (db().prepare("SELECT entry_id FROM unseen_bookmark ORDER BY id DESC").all() as { entry_id: string }[]).map((r) => r.entry_id));
  rpc("unseen.bookmark", z.object({ entryId }), ({ entryId }) => {
    const had = db().prepare("DELETE FROM unseen_bookmark WHERE entry_id = ?").run(entryId).changes > 0;
    if (!had) db().prepare("INSERT INTO unseen_bookmark (entry_id) VALUES (?)").run(entryId);
    return !had;
  });

  rpc("unseen.reflections", z.object({ entryId: entryId.optional() }), ({ entryId }) => {
    requireUnlocked();
    const rows = (entryId
      ? db().prepare("SELECT * FROM unseen_reflection WHERE entry_id = ? ORDER BY id DESC").all(entryId)
      : db().prepare("SELECT * FROM unseen_reflection ORDER BY id DESC LIMIT 500").all()) as { id: number; entry_id: string | null; body: string; created_at: string; updated_at: string }[];
    return rows.map((r) => ({ id: r.id, entryId: r.entry_id, body: openStr(r.body), createdAt: r.created_at, updatedAt: r.updated_at }));
  });
  rpc("unseen.reflection.save", z.object({ id: z.number().int().optional(), entryId: entryId.nullable().optional(), body: z.string().min(1).max(20000) }), (a) => {
    requireUnlocked();
    if (a.id) { db().prepare("UPDATE unseen_reflection SET body = ?, updated_at = datetime('now') WHERE id = ?").run(seal(a.body), a.id); return a.id; }
    return Number(db().prepare("INSERT INTO unseen_reflection (entry_id, body) VALUES (?, ?)").run(a.entryId ?? null, seal(a.body)).lastInsertRowid);
  });
  rpc("unseen.reflection.delete", id, ({ id }) => { db().prepare("DELETE FROM unseen_reflection WHERE id = ?").run(id); });

  rpc("unseen.collections", z.undefined(), () => {
    requireUnlocked();
    return (db().prepare("SELECT id, name FROM unseen_collection ORDER BY id").all() as { id: number; name: string }[]).map((c) => ({
      id: c.id, name: openStr(c.name),
      entries: (db().prepare("SELECT entry_id FROM unseen_collection_item WHERE collection_id = ? ORDER BY id").all(c.id) as { entry_id: string }[]).map((r) => r.entry_id),
    }));
  });
  rpc("unseen.collection.create", z.object({ name: z.string().min(1).max(100) }), ({ name }) => { requireUnlocked(); return Number(db().prepare("INSERT INTO unseen_collection (name) VALUES (?)").run(seal(name)).lastInsertRowid); });
  rpc("unseen.collection.delete", id, ({ id }) => { db().prepare("DELETE FROM unseen_collection WHERE id = ?").run(id); });
  rpc("unseen.collection.toggle", z.object({ collectionId: z.number().int(), entryId }), ({ collectionId, entryId }) => {
    const had = db().prepare("DELETE FROM unseen_collection_item WHERE collection_id = ? AND entry_id = ?").run(collectionId, entryId).changes > 0;
    if (!had) db().prepare("INSERT INTO unseen_collection_item (collection_id, entry_id) VALUES (?, ?)").run(collectionId, entryId);
    return !had;
  });

  rpc("unseen.visit", z.object({ entryId }), ({ entryId }) => {
    db().prepare("INSERT INTO unseen_visit (entry_id) VALUES (?) ON CONFLICT(entry_id) DO UPDATE SET visits = visits + 1, last_at = datetime('now')").run(entryId);
  });
  rpc("unseen.visits", z.undefined(), () => (db().prepare("SELECT entry_id, visits, last_at FROM unseen_visit ORDER BY last_at DESC LIMIT 100").all() as { entry_id: string; visits: number; last_at: string }[]).map((r) => ({ entryId: r.entry_id, visits: r.visits, lastAt: r.last_at })));

  /**
   * Narrates the English reading with the same offline voices as the Virtual Pulpit. This is a modern synthetic voice
   * reading a translation; it is never presented as ancient or reconstructed pronunciation. Cached by content hash.
   */
  const narrateFile = async (text: string, voice: string, speed: number): Promise<string> => {
    const hash = audioHash(voice, speed, "unseen", text);
    for (const ext of ["mp3", "wav"]) { const f = path.join(audioDir(), `${hash}.${ext}`); if (fs.existsSync(f)) return f; }
    return path.join(audioDir(), (await renderSection("scripture", text, voice, speed, hash)).file);
  };
  const pathId = z.string().min(1).max(40).regex(/^[a-z0-9-]+$/);
  rpc("unseen.journeys", z.undefined(), () => {
    requireUnlocked();
    const rows = db().prepare("SELECT * FROM unseen_journey ORDER BY updated_at DESC").all() as { path_id: string; step: number; commitment: string | null; started_at: string; updated_at: string; completed_at: string | null }[];
    return rows.map((r) => ({ pathId: r.path_id, step: r.step, commitment: r.commitment ? openStr(r.commitment) : "", startedAt: r.started_at, updatedAt: r.updated_at, completedAt: r.completed_at }));
  });
  rpc("unseen.journey.save", z.object({ pathId, step: z.number().int().min(1).max(7), commitment: z.string().max(5000).optional(), complete: z.boolean().optional() }), (a) => {
    requireUnlocked();
    const had = db().prepare("SELECT step, commitment FROM unseen_journey WHERE path_id = ?").get(a.pathId) as { step: number; commitment: string | null } | undefined;
    const commitment = a.commitment === undefined ? had?.commitment ?? null : a.commitment ? seal(a.commitment) : null;
    const step = Math.max(a.step, had?.step ?? 1);
    db().prepare("INSERT INTO unseen_journey (path_id, step, commitment, completed_at) VALUES (?, ?, ?, CASE WHEN ? THEN datetime('now') END) ON CONFLICT(path_id) DO UPDATE SET step = excluded.step, commitment = excluded.commitment, updated_at = datetime('now'), completed_at = CASE WHEN ? THEN COALESCE(completed_at, datetime('now')) ELSE completed_at END")
      .run(a.pathId, step, commitment, a.complete ? 1 : 0, a.complete ? 1 : 0);
  });
  rpc("unseen.journey.reset", z.object({ pathId }), ({ pathId }) => { db().prepare("DELETE FROM unseen_journey WHERE path_id = ?").run(pathId); });

  const narrateIn = z.object({ text: z.string().min(1).max(12000), voice: z.string().max(40).default("michael"), speed: z.number().min(0.7).max(1.3).default(0.92) });
  rpc("unseen.narrate", narrateIn, async ({ text, voice, speed }) => ({ url: mediaUrl(path.join("audio", path.basename(await narrateFile(text, voice, speed)))) }));
  /** Same audio as raw bytes, for the Web Audio panner in the immersive scenes (a media element would be silent across origins in dev). */
  rpc("unseen.narrateData", narrateIn, async ({ text, voice, speed }) => {
    const f = await narrateFile(text, voice, speed);
    return { mime: f.endsWith(".mp3") ? "audio/mpeg" : "audio/wav", b64: fs.readFileSync(f).toString("base64") };
  });
}
