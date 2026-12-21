import os from "node:os";
import { z } from "zod";
import { recommendModels, systemPrompt, type ProfileId } from "../../shared/profiles";
import { getAllSettings, openDatabase } from "../database";
import { emit, rpc } from "../rpc";
import { open, seal } from "../services/vault";
import type * as ollamaTypes from "./ollama";
import * as rt from "./runtime";

const profileSchema = z.enum(["scholar", "companion", "formation", "recovery", "examiner", "discernment", "pastor"]);
const inflight = new Map<string, AbortController>();

async function params(_profile: ProfileId) {
  const model = await rt.autoSelectModel();
  if (!model) throw new Error("No local model found. Open the AI Engine to see what was detected.");
  const s = getAllSettings();
  return { model, temperature: s.aiTemperature, numCtx: s.aiNumCtx, numThread: s.aiNumThread };
}

const friendly = (e: unknown) => {
  const m = e instanceof Error ? e.message : String(e);
  return /fetch failed|ECONNREFUSED/.test(m) ? "The local AI runtime is not running. Start it from the AI Engine screen." : m;
};

/** Keeps the prompt inside the context window (~3 chars per token, leaving room for the reply). */
function fit(messages: { role: string; content: string }[], numCtx: number) {
  const budget = Math.floor(numCtx * 3 * 0.7);
  const [sys, ...rest] = messages;
  let used = sys.content.length;
  const keep: typeof rest = [];
  for (let i = rest.length - 1; i >= 0; i--) {
    used += rest[i].content.length;
    if (used > budget && keep.length > 0) break;
    keep.unshift(rest[i]);
  }
  return [sys, ...keep];
}

export async function complete(profile: ProfileId, prompt: string, context?: string, json = false, maxTokens?: number, onToken?: (t: string) => void, signal?: AbortSignal): Promise<string> {
  const p = await params(profile);
  let text = "";
  try {
    await rt.chatStream({ ...p, json, maxTokens, messages: fit([{ role: "system", content: systemPrompt(profile, context) }, { role: "user", content: prompt }], p.numCtx) }, (t) => { text += t; onToken?.(t); }, signal ? AbortSignal.any([signal, AbortSignal.timeout(10 * 60_000)]) : AbortSignal.timeout(10 * 60_000));
  } catch (e) { throw new Error(friendly(e)); }
  return text;
}

export function registerAiRpc(): void {
  rpc("ai.status", z.undefined(), async () => {
    const st = await rt.status();
    let models: ollamaTypes.OllamaModel[] = [];
    let running: ollamaTypes.RunningModel[] = [];
    // llama.cpp models are files on disk, so they are listable even while the server is stopped
    if (st.reachable || st.backend === "llamacpp") {
      [models, running] = await Promise.all([rt.listModels().catch(() => []), rt.runningModels().catch(() => [])]);
      if (models.length) await rt.autoSelectModel();
    }
    const totalGb = os.totalmem() / 1024 ** 3;
    return { ...st, models, running, totalRamBytes: os.totalmem(), freeRamBytes: os.freemem(), recommended: recommendModels(totalGb), selected: getAllSettings().aiModel };
  });
  rpc("ai.start", z.undefined(), () => rt.start());
  rpc("ai.stop", z.undefined(), () => rt.stop());
  rpc("ai.load", z.object({ model: z.string().min(1) }), ({ model }) => rt.loadModel(model));
  rpc("ai.unload", z.object({ model: z.string().min(1) }), ({ model }) => rt.unloadModel(model));

  rpc("ai.diagnostic", z.undefined(), async () => {
    const steps: { name: string; ok: boolean; detail: string }[] = [];
    const add = (name: string, ok: boolean, detail: string) => steps.push({ name, ok, detail });
    const st = await rt.status();
    const label = st.backend === "llamacpp" ? "llama.cpp (llama-server)" : "Ollama";
    add(`${label} installed`, !!st.binaryPath, st.binaryPath ?? "Not found on this machine");
    const models = await rt.listModels().catch(() => []);
    if (st.backend === "llamacpp") {
      if (models.length) await rt.autoSelectModel();
      if (!st.reachable && models.length) { try { await rt.start(); } catch (e) { add("Runtime starts", false, friendly(e)); } }
    }
    const st2 = st.backend === "llamacpp" ? await rt.status() : st;
    add("Runtime reachable", st2.reachable, st2.reachable ? `${label}${st2.version && st.backend === "ollama" ? " " + st2.version : ""} at 127.0.0.1` : st2.lastError ?? "No response; use Start runtime");
    if (st2.reachable) {
      add("Models installed", models.length > 0, `${models.length} found`);
      const sel = getAllSettings().aiModel;
      add("Selected model present", !!sel && models.some((m) => m.name === sel), sel || "No model selected");
      if (sel && models.some((m) => m.name === sel)) {
        try {
          const t0 = Date.now();
          let n = 0;
          const stats = await rt.chatStream({ model: sel, messages: [{ role: "user", content: "Reply with the single word: ready" }], temperature: 0, numCtx: 512, numThread: getAllSettings().aiNumThread }, () => n++, AbortSignal.timeout(180_000));
          add("Test generation", true, `${((Date.now() - t0) / 1000).toFixed(1)}s total, ${stats.tokensPerSec.toFixed(1)} tokens/s`);
        } catch (e) { add("Test generation", false, friendly(e)); }
      }
      const emb = getAllSettings().aiEmbedModel;
      if (emb) {
        try { const e = await rt.embed(emb, ["test"]); add("Embedding model", true, `${emb} (${e[0].length} dims)`); } catch (err) { add("Embedding model", false, friendly(err)); }
      } else add("Embedding model", false, "Not configured; library search will use keyword search only");
    }
    return steps;
  });

  rpc("ai.conversation", z.object({ scope: z.string(), scopeKey: z.string().nullable().default(null), profile: profileSchema }), ({ scope, scopeKey, profile }) => {
    const db = openDatabase();
    let c = db.prepare("SELECT id, profile FROM ai_conversation WHERE scope = ? AND IFNULL(scope_key,'') = IFNULL(?,'') ORDER BY id DESC LIMIT 1").get(scope, scopeKey) as { id: number; profile: string } | undefined;
    if (!c) {
      const id = Number(db.prepare("INSERT INTO ai_conversation (scope, scope_key, profile) VALUES (?, ?, ?)").run(scope, scopeKey, profile).lastInsertRowid);
      c = { id, profile };
    }
    const rows = db.prepare("SELECT id, role, content, model, tokens_per_sec AS tps, created_at AS at FROM ai_message WHERE conversation_id = ? ORDER BY id").all(c.id) as { id: number; role: string; content: string; model: string | null; tps: number | null; at: string }[];
    return { id: c.id, messages: rows.map((r) => ({ ...r, content: open(r.content) })) };
  });
  rpc("ai.conversation.clear", z.object({ id: z.number().int() }), ({ id }) => { openDatabase().prepare("DELETE FROM ai_message WHERE conversation_id = ?").run(id); });

  rpc("ai.send", z.object({ requestId: z.string().min(1).max(80), conversationId: z.number().int(), text: z.string().min(1).max(20000), profile: profileSchema, context: z.string().max(60000).optional() }), async ({ requestId, conversationId, text, profile, context }) => {
    const db = openDatabase();
    const conv = db.prepare("SELECT scope FROM ai_conversation WHERE id = ?").get(conversationId) as { scope: string } | undefined;
    if (!conv) throw new Error("Conversation not found");
    const sealed = conv.scope === "recovery";
    const store = (v: string) => (sealed ? seal(v) : v);
    let p!: Awaited<ReturnType<typeof params>>;
    try { p = await params(profile); } catch (e) { emit("ai:stream", { requestId, type: "error", error: friendly(e) }); return { requestId }; }

    db.prepare("INSERT INTO ai_message (conversation_id, role, content) VALUES (?, 'user', ?)").run(conversationId, store(text));
    const history = (db.prepare("SELECT role, content FROM ai_message WHERE conversation_id = ? ORDER BY id DESC LIMIT 14").all(conversationId) as { role: string; content: string }[]).reverse().map((m) => ({ role: m.role, content: open(m.content) ?? "" }));
    const messages = fit([{ role: "system", content: systemPrompt(profile, context) }, ...history], p.numCtx);

    const ac = new AbortController();
    inflight.set(requestId, ac);
    let acc = "";
    void rt.chatStream({ ...p, messages }, (t) => { acc += t; emit("ai:stream", { requestId, type: "token", token: t }); }, ac.signal)
      .then((stats) => {
        const id = Number(db.prepare("INSERT INTO ai_message (conversation_id, role, content, model, tokens_per_sec) VALUES (?, 'assistant', ?, ?, ?)").run(conversationId, store(acc), p.model, stats.tokensPerSec).lastInsertRowid);
        db.prepare("UPDATE ai_conversation SET updated_at = datetime('now') WHERE id = ?").run(conversationId);
        emit("ai:stream", { requestId, type: "done", messageId: id, tps: stats.tokensPerSec });
      })
      .catch((e) => {
        if (ac.signal.aborted && acc) {
          db.prepare("INSERT INTO ai_message (conversation_id, role, content, model) VALUES (?, 'assistant', ?, ?)").run(conversationId, store(acc), p.model);
          emit("ai:stream", { requestId, type: "done", aborted: true });
        } else emit("ai:stream", { requestId, type: "error", error: friendly(e) });
      })
      .finally(() => inflight.delete(requestId));
    return { requestId };
  });
  rpc("ai.abort", z.object({ requestId: z.string() }), ({ requestId }) => { inflight.get(requestId)?.abort(); });

  rpc("ai.complete", z.object({ profile: profileSchema, prompt: z.string().max(60000), context: z.string().max(60000).optional(), json: z.boolean().optional() }), ({ profile, prompt, context, json }) => complete(profile, prompt, context, json));
}

export function shutdownAi(): void { for (const a of inflight.values()) a.abort(); rt.stop(); }
export async function maybeAutoStart(): Promise<void> {
  if (getAllSettings().aiAutoStart) await rt.start().catch(() => {});
}
