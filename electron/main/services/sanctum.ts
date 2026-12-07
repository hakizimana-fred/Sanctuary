import { z } from "zod";
import { openDatabase } from "../database";
import { rpc } from "../rpc";
import { logPractice, type PracticeKind } from "./practice";
import { open, openStr, requireUnlocked, seal } from "./vault";

const db = () => openDatabase();
const id = z.object({ id: z.number().int() });
const s = (max = 20000) => z.string().max(max).optional();

export function registerSanctumRpc(): void {
  // ---- Recovery goals ----
  rpc("goal.list", z.undefined(), () => {
    requireUnlocked();
    return (db().prepare("SELECT * FROM recovery_goal WHERE archived = 0 ORDER BY id DESC").all() as { id: number; name: string; category: string; why: string | null; started_at: string }[]).map((g) => ({
      id: g.id, name: openStr(g.name), category: g.category, why: openStr(g.why), startedAt: g.started_at,
      habits: (db().prepare("SELECT id, text FROM replacement_habit WHERE goal_id = ?").all(g.id) as { id: number; text: string }[]).map((h) => ({ id: h.id, text: openStr(h.text) })),
      urgeCount: (db().prepare("SELECT COUNT(*) AS n FROM urge_session WHERE goal_id = ?").get(g.id) as { n: number }).n,
    }));
  });
  rpc("goal.create", z.object({ name: z.string().min(1).max(200), category: z.string().max(60), why: s() }), (a) => {
    requireUnlocked();
    return Number(db().prepare("INSERT INTO recovery_goal (name, category, why) VALUES (?,?,?)").run(seal(a.name), a.category, seal(a.why ?? "")).lastInsertRowid);
  });
  rpc("goal.archive", id, ({ id }) => { db().prepare("UPDATE recovery_goal SET archived = 1 WHERE id = ?").run(id); });
  rpc("habit.add", z.object({ goalId: z.number().int(), text: z.string().min(1).max(300) }), ({ goalId, text }) => { requireUnlocked(); db().prepare("INSERT INTO replacement_habit (goal_id, text) VALUES (?,?)").run(goalId, seal(text)); });
  rpc("habit.delete", id, ({ id }) => { db().prepare("DELETE FROM replacement_habit WHERE id = ?").run(id); });

  // ---- Trigger journal ----
  const trig = z.object({ goalId: z.number().int().nullable(), situation: s(), emotion: s(), trigger: s(), intensity: z.number().int().min(0).max(10), response: s(), outcome: s(), reflection: s() });
  rpc("trigger.add", trig, (a) => {
    requireUnlocked();
    db().prepare("INSERT INTO trigger_entry (goal_id, situation, emotion, trigger_text, intensity, response, outcome, reflection) VALUES (?,?,?,?,?,?,?,?)")
      .run(a.goalId, seal(a.situation ?? ""), seal(a.emotion ?? ""), seal(a.trigger ?? ""), a.intensity, seal(a.response ?? ""), seal(a.outcome ?? ""), seal(a.reflection ?? ""));
    logPractice("recovery", 0, "trigger journal");
  });
  rpc("trigger.list", z.object({ limit: z.number().int().default(100) }), ({ limit }) => {
    requireUnlocked();
    return (db().prepare("SELECT * FROM trigger_entry ORDER BY id DESC LIMIT ?").all(limit) as Record<string, string | number | null>[]).map((r) => ({
      id: r.id, goalId: r.goal_id, at: r.at, intensity: r.intensity, situation: openStr(r.situation as string), emotion: openStr(r.emotion as string), trigger: openStr(r.trigger_text as string),
      response: openStr(r.response as string), outcome: openStr(r.outcome as string), reflection: openStr(r.reflection as string),
    }));
  });
  rpc("trigger.delete", id, ({ id }) => { db().prepare("DELETE FROM trigger_entry WHERE id = ?").run(id); });

  // ---- Urge intervention ----
  rpc("urge.save", z.object({ goalId: z.number().int().nullable(), intensityStart: z.number().int().min(0).max(10), intensityEnd: z.number().int().min(0).max(10).nullable(), identified: s(), actionTaken: s(), reflection: s(), contacted: z.boolean() }), (a) => {
    requireUnlocked();
    db().prepare("INSERT INTO urge_session (goal_id, intensity_start, intensity_end, identified, action_taken, reflection, contacted) VALUES (?,?,?,?,?,?,?)")
      .run(a.goalId, a.intensityStart, a.intensityEnd, seal(a.identified ?? ""), seal(a.actionTaken ?? ""), seal(a.reflection ?? ""), a.contacted ? 1 : 0);
    logPractice("recovery", 0, "urge session");
    if (a.contacted) logPractice("accountability", 0, "contacted a trusted person");
  });
  rpc("urge.list", z.undefined(), () => {
    requireUnlocked();
    return (db().prepare("SELECT * FROM urge_session ORDER BY id DESC LIMIT 200").all() as Record<string, string | number | null>[]).map((r) => ({
      id: r.id, goalId: r.goal_id, at: r.started_at, start: r.intensity_start, end: r.intensity_end, identified: openStr(r.identified as string), actionTaken: openStr(r.action_taken as string), reflection: openStr(r.reflection as string), contacted: !!r.contacted,
    }));
  });

  // ---- Milestones & support contacts ----
  rpc("milestone.add", z.object({ goalId: z.number().int().nullable(), title: z.string().min(1).max(200), note: s(), at: z.string().optional() }), (a) => {
    requireUnlocked();
    db().prepare("INSERT INTO milestone (goal_id, title, note, at) VALUES (?,?,?, COALESCE(?, date('now')))").run(a.goalId, seal(a.title), seal(a.note ?? ""), a.at ?? null);
  });
  rpc("milestone.list", z.undefined(), () => { requireUnlocked(); return (db().prepare("SELECT * FROM milestone ORDER BY at DESC, id DESC").all() as { id: number; goal_id: number | null; title: string; note: string | null; at: string }[]).map((m) => ({ id: m.id, goalId: m.goal_id, title: openStr(m.title), note: openStr(m.note), at: m.at })); });
  rpc("milestone.delete", id, ({ id }) => { db().prepare("DELETE FROM milestone WHERE id = ?").run(id); });
  rpc("contact.add", z.object({ name: z.string().min(1).max(120), detail: s(300), role: s(60) }), (a) => { requireUnlocked(); db().prepare("INSERT INTO support_contact (name, detail, role) VALUES (?,?,?)").run(seal(a.name), seal(a.detail ?? ""), a.role ?? ""); });
  rpc("contact.list", z.undefined(), () => { requireUnlocked(); return (db().prepare("SELECT * FROM support_contact ORDER BY id").all() as { id: number; name: string; detail: string | null; role: string | null }[]).map((c) => ({ id: c.id, name: openStr(c.name), detail: openStr(c.detail), role: c.role ?? "" })); });
  rpc("contact.delete", id, ({ id }) => { db().prepare("DELETE FROM support_contact WHERE id = ?").run(id); });

  // ---- Recovery overview (counts and trends only; no scores) ----
  rpc("recovery.overview", z.undefined(), () => {
    requireUnlocked();
    const urgeWeeks = db().prepare("SELECT strftime('%Y-%W', started_at) AS wk, COUNT(*) AS urges, AVG(intensity_start) AS avgStart, AVG(intensity_end) AS avgEnd FROM urge_session GROUP BY wk ORDER BY wk DESC LIMIT 12").all();
    const triggers = (db().prepare("SELECT trigger_text, emotion, intensity, at FROM trigger_entry ORDER BY id DESC LIMIT 200").all() as { trigger_text: string; emotion: string; intensity: number; at: string }[]);
    const tally = (xs: string[]) => Object.entries(xs.filter(Boolean).reduce<Record<string, number>>((m, x) => { const k = x.trim().toLowerCase(); m[k] = (m[k] ?? 0) + 1; return m; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const hours = db().prepare("SELECT CAST(strftime('%H', started_at) AS INTEGER) AS h, COUNT(*) AS n FROM urge_session GROUP BY h").all();
    return {
      urgeWeeks: (urgeWeeks as { wk: string }[]).reverse(), topTriggers: tally(triggers.map((t) => openStr(t.trigger_text))), topEmotions: tally(triggers.map((t) => openStr(t.emotion))), urgeHours: hours,
      totals: { urges: (db().prepare("SELECT COUNT(*) AS n FROM urge_session").get() as { n: number }).n, triggers: triggers.length, contacted: (db().prepare("SELECT COUNT(*) AS n FROM urge_session WHERE contacted = 1").get() as { n: number }).n },
    };
  });

  // ---- Journal ----
  const entry = z.object({ id: z.number().int().optional(), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), kind: z.enum(["daily", "scripture", "prayer", "struggle", "gratitude", "insight", "free"]), title: s(200), body: z.string().min(1).max(200000), tags: z.array(z.string().max(40)).max(20) });
  rpc("journal.save", entry, (a) => {
    requireUnlocked();
    const tags = seal(JSON.stringify(a.tags));
    if (a.id) { db().prepare("UPDATE journal_entry SET date=?, kind=?, title=?, body=?, tags=?, updated_at=datetime('now') WHERE id=?").run(a.date, a.kind, seal(a.title ?? ""), seal(a.body), tags, a.id); return a.id; }
    const nid = Number(db().prepare("INSERT INTO journal_entry (date, kind, title, body, tags) VALUES (?,?,?,?,?)").run(a.date, a.kind, seal(a.title ?? ""), seal(a.body), tags).lastInsertRowid);
    logPractice("journaling", 0, a.kind);
    return nid;
  });
  rpc("journal.list", z.object({ q: z.string().max(200).optional(), month: z.string().regex(/^\d{4}-\d{2}$/).optional(), tag: z.string().optional() }), ({ q, month, tag }) => {
    requireUnlocked();
    const rows = db().prepare(`SELECT * FROM journal_entry ${month ? "WHERE date LIKE ? || '%'" : ""} ORDER BY date DESC, id DESC LIMIT 1000`).all(...(month ? [month] : [])) as Record<string, string>[];
    const all = rows.map((r) => ({ id: Number(r.id), date: r.date, kind: r.kind, title: openStr(r.title), body: openStr(r.body), tags: JSON.parse(openStr(r.tags) || "[]") as string[] }));
    const needle = q?.toLowerCase();
    // Search happens in memory so it also works when content is encrypted at rest.
    return all.filter((e) => (!needle || `${e.title} ${e.body} ${e.tags.join(" ")}`.toLowerCase().includes(needle)) && (!tag || e.tags.includes(tag)));
  });
  rpc("journal.delete", id, ({ id }) => { db().prepare("DELETE FROM journal_entry WHERE id = ?").run(id); });

  // ---- Practices dashboard (optional, non-gamified) ----
  rpc("practice.log", z.object({ kind: z.enum(["scripture", "prayer", "contemplation", "learning", "journaling", "recovery", "charity", "accountability"]), minutes: z.number().int().min(0).max(1440), ref: s(200) }), ({ kind, minutes, ref }) => logPractice(kind as PracticeKind, minutes, ref));
  rpc("practice.summary", z.object({ weeks: z.number().int().min(1).max(52).default(12) }), ({ weeks }) => ({
    perWeek: db().prepare("SELECT strftime('%Y-%W', at) AS wk, kind, COUNT(*) AS n, SUM(minutes) AS minutes FROM practice_log WHERE at >= date('now', ? || ' days') GROUP BY wk, kind ORDER BY wk").all(String(-7 * weeks)),
    thisWeek: db().prepare("SELECT kind, COUNT(*) AS n, SUM(minutes) AS minutes FROM practice_log WHERE at >= date('now', '-6 days') GROUP BY kind").all(),
    recent: db().prepare("SELECT kind, minutes, ref, at FROM practice_log ORDER BY id DESC LIMIT 12").all(),
  }));
  void open;
}
