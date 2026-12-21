import { getAllSettings } from "../database";

export interface OllamaModel { name: string; size: number; quantization: string; parameterSize: string; family: string }
export interface RunningModel { name: string; size: number; sizeVram: number; expiresAt: string }

const base = () => {
  const u = getAllSettings().aiEndpoint;
  if (!/^https?:\/\/(127\.0\.0\.1|localhost|\[::1\])(:\d+)?/.test(u)) throw new Error("AI endpoint must be loopback");
  return u.replace(/\/$/, "");
};

async function j<T>(path: string, init?: RequestInit, timeoutMs = 8000): Promise<T> {
  const res = await fetch(base() + path, { ...init, signal: init?.signal ?? AbortSignal.timeout(timeoutMs) });
  if (!res.ok) throw new Error(`Ollama ${path} -> ${res.status} ${(await res.text()).slice(0, 200)}`);
  return (await res.json()) as T;
}
const post = (body: unknown): RequestInit => ({ method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

export async function version(): Promise<string | null> {
  try { return (await j<{ version: string }>("/api/version", undefined, 1500)).version; } catch { return null; }
}

export async function listModels(): Promise<OllamaModel[]> {
  const r = await j<{ models: { name: string; size: number; details?: { quantization_level?: string; parameter_size?: string; family?: string } }[] }>("/api/tags");
  return r.models.map((m) => ({
    name: m.name, size: m.size, quantization: m.details?.quantization_level ?? "?", parameterSize: m.details?.parameter_size ?? "?", family: m.details?.family ?? "?",
  }));
}

export async function runningModels(): Promise<RunningModel[]> {
  const r = await j<{ models: { name: string; size: number; size_vram: number; expires_at: string }[] }>("/api/ps");
  return r.models.map((m) => ({ name: m.name, size: m.size, sizeVram: m.size_vram, expiresAt: m.expires_at }));
}

export const loadModel = (model: string, keepAlive = "30m") => j("/api/generate", post({ model, prompt: "", keep_alive: keepAlive }), 600000);
export const unloadModel = (model: string) => j("/api/generate", post({ model, prompt: "", keep_alive: 0 }));

export interface ChatOpts { model: string; messages: { role: string; content: string }[]; temperature: number; numCtx: number; numThread: number; json?: boolean; maxTokens?: number }
export interface ChatStats { tokensPerSec: number; evalCount: number }

/** Streams tokens from /api/chat. Resolves with stats; rejects on failure/abort. */
export async function chatStream(o: ChatOpts, onToken: (t: string) => void, signal: AbortSignal): Promise<ChatStats> {
  const res = await fetch(base() + "/api/chat", {
    ...post({
      model: o.model, messages: o.messages, stream: true, keep_alive: "30m", ...(o.json ? { format: "json" } : {}),
      options: { temperature: o.temperature, num_ctx: o.numCtx, ...(o.maxTokens ? { num_predict: o.maxTokens } : {}), ...(o.numThread > 0 ? { num_thread: o.numThread } : {}) },
    }),
    signal,
  });
  if (!res.ok || !res.body) throw new Error(`Model error ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  let stats: ChatStats = { tokensPerSec: 0, evalCount: 0 };
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let nl: number;
    while ((nl = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (!line) continue;
      const o2 = JSON.parse(line) as { message?: { content: string }; error?: string; done?: boolean; eval_count?: number; eval_duration?: number };
      if (o2.error) throw new Error(o2.error);
      if (o2.message?.content) onToken(o2.message.content);
      if (o2.done && o2.eval_count && o2.eval_duration) stats = { evalCount: o2.eval_count, tokensPerSec: o2.eval_count / (o2.eval_duration / 1e9) };
    }
  }
  return stats;
}

export async function embed(model: string, input: string[]): Promise<number[][]> {
  const r = await j<{ embeddings: number[][] }>("/api/embed", post({ model, input }), 120000);
  return r.embeddings;
}
