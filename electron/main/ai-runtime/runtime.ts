import { getAllSettings, setSetting } from "../database";
import * as llama from "./llamacpp";
import * as ollama from "./ollama";
import * as supervisor from "./supervisor";

/**
 * Picks the local inference backend. Ollama wins when it is running or installed; otherwise a llama.cpp
 * `llama-server` build with a local GGUF (e.g. an already-downloaded Qwen) is used. Nothing here leaves loopback.
 */
export type Backend = "ollama" | "llamacpp";

export async function backend(): Promise<Backend> {
  if ((await ollama.version()) !== null) return "ollama";
  if (await supervisor.findBinary()) return "ollama";
  return llama.available() ? "llamacpp" : "ollama";
}

export async function status() {
  const b = await backend();
  if (b === "llamacpp") {
    const s = llama.status();
    const v = await llama.version();
    return { backend: b, binaryPath: s.binaryPath, reachable: v !== null, version: v, managedPid: s.managedPid, desired: true, lastError: s.lastError };
  }
  return { backend: b, ...(await supervisor.status()) };
}

export async function listModels() { return (await backend()) === "llamacpp" ? llama.listModels() : ollama.listModels(); }
export async function runningModels() { return (await backend()) === "llamacpp" ? llama.runningModels() : ollama.runningModels(); }

/** If no model is selected (or the selection vanished), picks an installed one, preferring Qwen, so users never re-configure. */
export async function autoSelectModel(): Promise<string> {
  const cur = getAllSettings().aiModel;
  const models = await listModels().catch(() => []);
  if (cur && models.some((m) => m.name === cur)) return cur;
  const pick = models.find((m) => /qwen/i.test(m.name) && !/embed/i.test(m.name)) ?? models.find((m) => !/embed/i.test(m.name));
  if (pick) { setSetting("aiModel", pick.name); return pick.name; }
  return cur;
}

export async function start(): Promise<void> {
  if ((await backend()) === "llamacpp") { const m = await autoSelectModel(); if (!m) throw new Error("No GGUF model found."); return llama.loadModel(m); }
  return supervisor.start();
}
export function stop(): void { llama.stop(); supervisor.stop(); }

export async function loadModel(model: string) { return (await backend()) === "llamacpp" ? llama.loadModel(model) : ollama.loadModel(model); }
export async function unloadModel(model: string) { return (await backend()) === "llamacpp" ? llama.stop() : ollama.unloadModel(model); }

export async function chatStream(o: ollama.ChatOpts, onToken: (t: string) => void, signal: AbortSignal) {
  return (await backend()) === "llamacpp" ? llama.chatStream(o, onToken, signal) : ollama.chatStream(o, onToken, signal);
}

export async function embed(model: string, input: string[]) {
  if ((await backend()) === "llamacpp") throw new Error("Semantic embeddings need Ollama with an embedding model; library search uses keyword search with this runtime.");
  return ollama.embed(model, input);
}
