import Database from "better-sqlite3";
import { app } from "electron";
import fs from "node:fs";
import path from "node:path";
import { DEFAULT_SETTINGS, settingValueSchemas, SETTING_KEYS, type SettingKey, type SettingsShape, type Workspace } from "../../shared/ipc";

// Migrations are inlined at build time by esbuild (loader: .sql -> text).
import m0001 from "./migrations/0001_foundation.sql";
import m0002 from "./migrations/0002_vault_ai_scripture.sql";
import m0003 from "./migrations/0003_academy.sql";
import m0004 from "./migrations/0004_sanctum_prayer.sql";
import m0005 from "./migrations/0005_library_notes.sql";
import m0006 from "./migrations/0006_bundled_content.sql";
import m0007 from "./migrations/0007_pulpit.sql";
import m0008 from "./migrations/0008_unseen.sql";
import m0009 from "./migrations/0009_unseen_journey.sql";
const MIGRATIONS: { version: number; sql: string }[] = [
  { version: 1, sql: m0001 }, { version: 2, sql: m0002 }, { version: 3, sql: m0003 }, { version: 4, sql: m0004 }, { version: 5, sql: m0005 }, { version: 6, sql: m0006 }, { version: 7, sql: m0007 }, { version: 8, sql: m0008 }, { version: 9, sql: m0009 },
];

let db: Database.Database | null = null;

export function dbPath(): string {
  return path.join(app.getPath("userData"), "sanctuary.db");
}

export function openDatabase(): Database.Database {
  if (db) return db;
  fs.mkdirSync(app.getPath("userData"), { recursive: true });
  db = new Database(dbPath());
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  migrate(db);
  return db;
}

export function closeDatabase(): void {
  db?.close();
  db = null;
}

function migrate(d: Database.Database): void {
  const current = d.pragma("user_version", { simple: true }) as number;
  for (const m of MIGRATIONS.filter((m) => m.version > current)) {
    d.transaction(() => {
      d.exec(m.sql);
      d.pragma(`user_version = ${m.version}`);
    })();
  }
}

export function schemaVersion(): number {
  return openDatabase().pragma("user_version", { simple: true }) as number;
}

export function getAllSettings(): SettingsShape {
  const rows = openDatabase().prepare("SELECT key, value FROM settings").all() as { key: string; value: string }[];
  const out: Record<string, unknown> = { ...DEFAULT_SETTINGS };
  for (const r of rows) {
    if (!(SETTING_KEYS as readonly string[]).includes(r.key)) continue;
    const k = r.key as SettingKey;
    try {
      const parsed = settingValueSchemas[k].safeParse(JSON.parse(r.value));
      if (parsed.success) out[k] = parsed.data;
    } catch {
      /* corrupt row: fall back to default */
    }
  }
  return out as SettingsShape;
}

export function setSetting<K extends SettingKey>(key: K, value: unknown): void {
  if (!(SETTING_KEYS as readonly string[]).includes(key)) throw new Error(`Unknown setting: ${key}`);
  const v = settingValueSchemas[key].parse(value);
  openDatabase()
    .prepare(
      `INSERT INTO settings (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`,
    )
    .run(key, JSON.stringify(v));
}

type WorkspaceRow = { id: number; name: string; layout: string };
const toWorkspace = (r: WorkspaceRow): Workspace => ({ id: r.id, name: r.name, layout: JSON.parse(r.layout) });

export function listWorkspaces(): Workspace[] {
  return (openDatabase().prepare("SELECT id, name, layout FROM workspaces ORDER BY id").all() as WorkspaceRow[]).map(toWorkspace);
}

export function saveWorkspace(w: { id?: number; name: string; layout: Record<string, unknown> }): Workspace {
  const d = openDatabase();
  if (w.id) {
    d.prepare("UPDATE workspaces SET name = ?, layout = ?, updated_at = datetime('now') WHERE id = ?").run(w.name, JSON.stringify(w.layout), w.id);
    return toWorkspace(d.prepare("SELECT id, name, layout FROM workspaces WHERE id = ?").get(w.id) as WorkspaceRow);
  }
  const info = d.prepare("INSERT INTO workspaces (name, layout) VALUES (?, ?)").run(w.name, JSON.stringify(w.layout));
  return { id: Number(info.lastInsertRowid), name: w.name, layout: w.layout };
}

export function deleteWorkspace(id: number): void {
  const d = openDatabase();
  const count = (d.prepare("SELECT COUNT(*) AS c FROM workspaces").get() as { c: number }).c;
  if (count <= 1) throw new Error("Cannot delete the last workspace");
  d.prepare("DELETE FROM workspaces WHERE id = ?").run(id);
}

export async function backupTo(file: string): Promise<void> {
  await openDatabase().backup(file);
}
