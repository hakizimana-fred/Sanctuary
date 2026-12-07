import { z } from "zod";
import { openDatabase } from "../database";
import { rpc } from "../rpc";
import { logPractice } from "./practice";
import { openStr, requireUnlocked, seal } from "./vault";

const db = () => openDatabase();
const id = z.object({ id: z.number().int() });

export function registerPrayerRpc(): void {
  rpc("prayer.save", z.object({ id: z.number().int().optional(), category: z.string().max(60), title: z.string().min(1).max(200), body: z.string().min(1).max(50000), scriptureRef: z.string().max(100).optional(), aiGenerated: z.boolean() }), (a) => {
    requireUnlocked();
    if (a.id) { db().prepare("UPDATE prayer SET category=?, title=?, body=?, scripture_ref=?, updated_at=datetime('now') WHERE id=?").run(a.category, seal(a.title), seal(a.body), a.scriptureRef ?? null, a.id); return a.id; }
    return Number(db().prepare("INSERT INTO prayer (category, title, body, scripture_ref, ai_generated) VALUES (?,?,?,?,?)").run(a.category, seal(a.title), seal(a.body), a.scriptureRef ?? null, a.aiGenerated ? 1 : 0).lastInsertRowid);
  });
  rpc("prayer.list", z.undefined(), () => {
    requireUnlocked();
    return (db().prepare("SELECT * FROM prayer ORDER BY updated_at DESC").all() as Record<string, string | number | null>[]).map((p) => ({ id: p.id, category: p.category, title: openStr(p.title as string), body: openStr(p.body as string), scriptureRef: p.scripture_ref, aiGenerated: !!p.ai_generated, updatedAt: p.updated_at }));
  });
  rpc("prayer.delete", id, ({ id }) => { db().prepare("DELETE FROM prayer WHERE id = ?").run(id); });

  rpc("plist.all", z.undefined(), () => {
    requireUnlocked();
    return (db().prepare("SELECT id, name FROM prayer_list ORDER BY id").all() as { id: number; name: string }[]).map((l) => ({
      id: l.id, name: openStr(l.name),
      items: (db().prepare("SELECT id, text, status FROM prayer_list_item WHERE list_id = ? ORDER BY id").all(l.id) as { id: number; text: string; status: string }[]).map((i) => ({ id: i.id, text: openStr(i.text), status: i.status })),
    }));
  });
  rpc("plist.create", z.object({ name: z.string().min(1).max(100) }), ({ name }) => { requireUnlocked(); return Number(db().prepare("INSERT INTO prayer_list (name) VALUES (?)").run(seal(name)).lastInsertRowid); });
  rpc("plist.delete", id, ({ id }) => { db().prepare("DELETE FROM prayer_list WHERE id = ?").run(id); });
  rpc("plist.addItem", z.object({ listId: z.number().int(), text: z.string().min(1).max(500) }), ({ listId, text }) => { requireUnlocked(); db().prepare("INSERT INTO prayer_list_item (list_id, text) VALUES (?,?)").run(listId, seal(text)); });
  rpc("plist.setStatus", z.object({ id: z.number().int(), status: z.enum(["open", "ongoing", "answered"]) }), ({ id, status }) => { db().prepare("UPDATE prayer_list_item SET status = ? WHERE id = ?").run(status, id); });
  rpc("plist.deleteItem", id, ({ id }) => { db().prepare("DELETE FROM prayer_list_item WHERE id = ?").run(id); });

  rpc("session.save", z.object({ kind: z.enum(["lectio", "silent", "heaven-room"]), minutes: z.number().int().min(0).max(600), passageRef: z.string().max(100).optional(), notes: z.string().max(50000).optional() }), (a) => {
    requireUnlocked();
    db().prepare("INSERT INTO prayer_session (kind, minutes, passage_ref, notes) VALUES (?,?,?,?)").run(a.kind, a.minutes, a.passageRef ?? null, seal(a.notes ?? ""));
    if (a.minutes > 0) logPractice(a.kind === "silent" ? "contemplation" : a.kind === "lectio" ? "prayer" : "contemplation", a.minutes, a.passageRef);
  });
  rpc("session.list", z.object({ kind: z.enum(["lectio", "silent", "heaven-room"]).optional() }), ({ kind }) => {
    requireUnlocked();
    return (db().prepare(`SELECT * FROM prayer_session ${kind ? "WHERE kind = ?" : ""} ORDER BY id DESC LIMIT 50`).all(...(kind ? [kind] : [])) as Record<string, string | number | null>[]).map((r) => ({ id: r.id, kind: r.kind, minutes: r.minutes, passageRef: r.passage_ref, notes: openStr(r.notes as string), at: r.at }));
  });
}
