import { spawn, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { getAllSettings } from "../database";
import { emit } from "../rpc";
import type { ChatOpts, ChatStats, OllamaModel } from "./ollama";

/** llama.cpp `llama-server` backend: used when Ollama is absent but a llama.cpp build and a GGUF model exist locally. */
export const PORT = 11435;
const BASE = `http://127.0.0.1:${PORT}`;
const home = os.homedir();

let child: ChildProcess | null = null;
let loaded: { model: string; numCtx: number; numThread: number } | null = null;
let lastError: string | null = null;
let starting: Promise<void> | null = null;

const safeDirs = (dir: string): string[] => { try { return fs.readdirSync(dir).map((n) => path.join(dir, n)); } catch { return []; } };

export function findServerBinary(): string | null {
  const rel = ["build/bin/llama-server", "bin/llama-server", "llama-server"];
  const roots = [
    ...safeDirs(path.join(home, ".local/share")).map((d) => path.join(d, "llama.cpp")),
    path.join(home, "llama.cpp"), path.join(home, ".local/llama.cpp"), path.join(home, "Development/llama.cpp"),
  ];
  for (const r of roots) for (const x of rel) { const p = path.join(r, x); if (fs.existsSync(p)) return p; }
  for (const p of [path.join(home, ".local/bin/llama-server"), "/usr/local/bin/llama-server", "/usr/bin/llama-server"]) if (fs.existsSync(p)) return p;
  return null;
}

function walkGguf(dir: string, depth: number, out: string[]): void {
  if (depth < 0) return;
  for (const p of safeDirs(dir)) {
    let st: fs.Stats;
    try { st = fs.statSync(p); } catch { continue; }
    if (st.isDirectory()) { if (!/node_modules|\.git$/.test(p)) walkGguf(p, depth - 1, out); }
    else if (p.endsWith(".gguf") && st.size > 50_000_000 && !/mmproj|embed/i.test(path.basename(p))) out.push(p);
  }
}

/** GGUF chat models on disk, Qwen first. The model "name" is the file name. */
export function findModels(): { name: string; file: string; size: number }[] {
  const dirs = [path.join(home, ".local/share"), path.join(home, "models"), path.join(home, ".cache/lm-studio/models"), path.join(home, ".lmstudio/models"), path.join(home, "Downloads")];
  const files: string[] = [];
  for (const d of dirs) walkGguf(d, 3, files);
  return [...new Set(files)]
    .map((f) => ({ name: path.basename(f), file: f, size: fs.statSync(f).size }))
    .sort((a, b) => Number(/qwen/i.test(b.name)) - Number(/qwen/i.test(a.name)) || b.size - a.size);
}

export const available = () => findServerBinary() !== null && findModels().length > 0;

async function health(timeoutMs = 1500): Promise<boolean> {
  try { return (await fetch(`${BASE}/health`, { signal: AbortSignal.timeout(timeoutMs) })).ok; } catch { return false; }
}

export const version = async (): Promise<string | null> => ((await health()) ? "llama.cpp" : null);

export const listModels = async (): Promise<OllamaModel[]> =>
  findModels().map((m) => {
    const q = /(q\d_[a-z0-9_]+|f16|bf16)/i.exec(m.name)?.[1]?.toUpperCase() ?? "?";
    const ps = /(\d+(?:\.\d+)?)b/i.exec(m.name)?.[1];
    return { name: m.name, size: m.size, quantization: q, parameterSize: ps ? `${ps}B` : "?", family: /qwen/i.test(m.name) ? "qwen" : "gguf" };
  });

export const runningModels = async () => (loaded && (await health()) ? [{ name: loaded.model, size: fs.statSync(findModels().find((m) => m.name === loaded!.model)?.file ?? "/").size, sizeVram: 0, expiresAt: "" }] : []);

export function status() {
  return { binaryPath: findServerBinary(), managedPid: child?.pid ?? null, lastError };
}

/** Starts llama-server with the given model; restarts it if the context/threads changed. Concurrent callers share one start. */
export function loadModel(model: string): Promise<void> {
  const s = getAllSettings();
  const want = { model, numCtx: s.aiNumCtx, numThread: s.aiNumThread };
  if (child && loaded && loaded.model === want.model && loaded.numCtx === want.numCtx && loaded.numThread === want.numThread) return starting ?? Promise.resolve();
  starting = (async () => {
    const bin = findServerBinary();
    if (!bin) throw new Error("llama-server (llama.cpp) was not found on this machine.");
    const file = findModels().find((m) => m.name === model)?.file;
    if (!file) throw new Error(`Model file "${model}" was not found on disk.`);
    stop();
    const threads = want.numThread > 0 ? want.numThread : Math.max(1, os.cpus().length - 1);
    const libDir = path.dirname(bin);
    child = spawn(bin, ["-m", file, "--host", "127.0.0.1", "--port", String(PORT), "-c", String(want.numCtx), "-t", String(threads), "--no-webui"], {
      env: { ...process.env, LD_LIBRARY_PATH: `${libDir}:${process.env.LD_LIBRARY_PATH ?? ""}` }, stdio: ["ignore", "ignore", "pipe"],
    });
    const proc = child;
    proc.stderr?.on("data", (d: Buffer) => { const l = d.toString().split("\n").filter((x) => /error|failed|abort/i.test(x)).slice(-1)[0]; if (l) lastError = l.slice(0, 300); });
    proc.on("exit", (code) => { if (child === proc) { child = null; loaded = null; emit("ai:runtime", { exited: true, code }); } });
    loaded = want;
    for (let i = 0; i < 240; i++) { // large models can take a while to map
      if (await health(800)) { lastError = null; return; }
      if (child !== proc) throw new Error(lastError ?? "llama-server exited while loading the model");
      await new Promise((r) => setTimeout(r, 500));
    }
    stop();
    throw new Error("llama-server did not become ready in time");
  })().finally(() => { starting = null; });
  return starting;
}

export function stop(): void {
  child?.kill("SIGTERM");
  child = null; loaded = null;
}

export async function chatStream(o: ChatOpts, onToken: (t: string) => void, signal: AbortSignal): Promise<ChatStats> {
  await loadModel(o.model);
  const res = await fetch(`${BASE}/v1/chat/completions`, {
    method: "POST", headers: { "content-type": "application/json" }, signal,
    body: JSON.stringify({ messages: o.messages, stream: true, temperature: o.temperature, max_tokens: o.maxTokens ?? Math.max(256, Math.floor(o.numCtx / 2)), ...(o.json ? { response_format: { type: "json_object" } } : {}) }),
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
      if (!line.startsWith("data:")) continue;
      const data = line.slice(5).trim();
      if (data === "[DONE]") continue;
      const j = JSON.parse(data) as { choices?: { delta?: { content?: string } }[]; timings?: { predicted_n?: number; predicted_per_second?: number }; error?: { message: string } };
      if (j.error) throw new Error(j.error.message);
      const t = j.choices?.[0]?.delta?.content;
      if (t) onToken(t);
      if (j.timings?.predicted_per_second) stats = { evalCount: j.timings.predicted_n ?? 0, tokensPerSec: j.timings.predicted_per_second };
    }
  }
  return stats;
}
