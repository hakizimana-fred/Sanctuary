import crypto from "node:crypto";
import { z } from "zod";
import { openDatabase } from "../database";
import { rpc } from "../rpc";

/**
 * Optional encryption at rest for personal text (journal, recovery, prayers).
 * Key = scrypt(passphrase, salt); values stored as "enc1:" + base64(iv|tag|ciphertext) using AES-256-GCM.
 * The key lives only in memory while unlocked. A lost passphrase means the sealed data cannot be recovered.
 */
const PREFIX = "enc1:";
let key: Buffer | null = null;

export class VaultLockedError extends Error {
  constructor() { super("VAULT_LOCKED"); }
}

const meta = () => openDatabase().prepare("SELECT salt, verifier FROM vault_meta WHERE id = 1").get() as { salt: string; verifier: string } | undefined;
const derive = (pass: string, salt: Buffer) => crypto.scryptSync(pass, salt, 32, { N: 2 ** 15, r: 8, p: 1, maxmem: 128 * 1024 * 1024 });

function encrypt(k: Buffer, plain: string): string {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", k, iv);
  const ct = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return PREFIX + Buffer.concat([iv, c.getAuthTag(), ct]).toString("base64");
}
function decrypt(k: Buffer, sealed: string): string {
  const raw = Buffer.from(sealed.slice(PREFIX.length), "base64");
  const d = crypto.createDecipheriv("aes-256-gcm", k, raw.subarray(0, 12));
  d.setAuthTag(raw.subarray(12, 28));
  return Buffer.concat([d.update(raw.subarray(28)), d.final()]).toString("utf8");
}

export const vaultEnabled = () => !!meta();
export const vaultLocked = () => vaultEnabled() && !key;

export function seal(v: string | null | undefined): string | null {
  if (v == null) return null;
  if (!vaultEnabled()) return v;
  if (!key) throw new VaultLockedError();
  return v.startsWith(PREFIX) ? v : encrypt(key, v);
}
export function open(v: string | null | undefined): string | null {
  if (v == null) return null;
  if (!v.startsWith(PREFIX)) return v;
  if (!key) throw new VaultLockedError();
  return decrypt(key, v);
}
export const openStr = (v: string | null | undefined) => open(v) ?? "";

/** Throws VaultLockedError up-front so UI can show the unlock screen instead of partial data. */
export function requireUnlocked(): void { if (vaultLocked()) throw new VaultLockedError(); }

const SEALED_COLUMNS: [string, string[]][] = [
  ["recovery_goal", ["name", "why"]], ["replacement_habit", ["text"]],
  ["trigger_entry", ["situation", "emotion", "trigger_text", "response", "outcome", "reflection"]],
  ["urge_session", ["identified", "action_taken", "reflection"]], ["milestone", ["title", "note"]],
  ["support_contact", ["name", "detail"]], ["journal_entry", ["title", "body", "tags"]],
  ["prayer", ["title", "body"]], ["prayer_list", ["name"]], ["prayer_list_item", ["text"]], ["prayer_session", ["notes"]],
  ["unseen_reflection", ["body"]], ["unseen_collection", ["name"]], ["unseen_journey", ["commitment"]],
];

function sealExisting(): void {
  const db = openDatabase();
  db.transaction(() => {
    for (const [table, cols] of SEALED_COLUMNS) {
      const upd = db.prepare(`UPDATE ${table} SET ${cols.map((c) => `${c} = ?`).join(", ")} WHERE id = ?`);
      for (const row of db.prepare(`SELECT id, ${cols.join(", ")} FROM ${table}`).all() as Record<string, string | null>[]) {
        upd.run(...cols.map((c) => seal(row[c])), row.id);
      }
    }
    // Recovery conversations.
    const msgs = db.prepare(`SELECT m.id, m.content FROM ai_message m JOIN ai_conversation c ON c.id = m.conversation_id WHERE c.scope = 'recovery'`).all() as { id: number; content: string }[];
    const u = db.prepare("UPDATE ai_message SET content = ? WHERE id = ?");
    for (const m of msgs) u.run(seal(m.content), m.id);
  })();
}

export function registerVaultRpc(): void {
  rpc("vault.status", z.undefined(), () => ({ enabled: vaultEnabled(), locked: vaultLocked() }));
  rpc("vault.setup", z.object({ passphrase: z.string().min(8).max(256) }), ({ passphrase }) => {
    if (vaultEnabled()) throw new Error("Vault already enabled");
    const salt = crypto.randomBytes(16);
    const k = derive(passphrase, salt);
    openDatabase().prepare("INSERT INTO vault_meta (id, salt, verifier) VALUES (1, ?, ?)").run(salt.toString("base64"), encrypt(k, "sanctuary-vault"));
    key = k;
    sealExisting();
    return { enabled: true, locked: false };
  });
  rpc("vault.unlock", z.object({ passphrase: z.string().max(256) }), ({ passphrase }) => {
    const m = meta();
    if (!m) return { enabled: false, locked: false };
    const k = derive(passphrase, Buffer.from(m.salt, "base64"));
    try { if (decrypt(k, m.verifier) !== "sanctuary-vault") throw new Error(); } catch { throw new Error("Incorrect passphrase"); }
    key = k;
    return { enabled: true, locked: false };
  });
  rpc("vault.lock", z.undefined(), () => { key = null; return { enabled: vaultEnabled(), locked: vaultEnabled() }; });
}
