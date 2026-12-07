import { execFile, spawn, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { getAllSettings } from "../database";
import { emit } from "../rpc";
import { version } from "./ollama";

let child: ChildProcess | null = null;
let desired = false;
let restarts = 0;
let lastError: string | null = null;

export function findBinary(): Promise<string | null> {
  const candidates = ["/usr/local/bin/ollama", "/usr/bin/ollama", path.join(os.homedir(), ".local/bin/ollama"), path.join(os.homedir(), "bin/ollama")];
  const hit = candidates.find((c) => fs.existsSync(c));
  if (hit) return Promise.resolve(hit);
  return new Promise((resolve) => execFile("which", ["ollama"], (err, out) => resolve(err ? null : out.trim() || null)));
}

export async function status() {
  const [binaryPath, v] = await Promise.all([findBinary(), version()]);
  return { binaryPath, reachable: v !== null, version: v, managedPid: child?.pid ?? null, desired, lastError };
}

/** Starts `ollama serve` if the endpoint is not already answering. Restarts with backoff after crashes while desired. */
export async function start(): Promise<void> {
  desired = true;
  if ((await version()) !== null) return;
  const bin = await findBinary();
  if (!bin) { lastError = "Ollama is not installed."; throw new Error(lastError); }
  const host = new URL(getAllSettings().aiEndpoint).host;
  child = spawn(bin, ["serve"], { env: { ...process.env, OLLAMA_HOST: host }, stdio: ["ignore", "ignore", "pipe"] });
  child.stderr?.on("data", (d: Buffer) => { lastError = d.toString().split("\n").filter(Boolean).slice(-1)[0] ?? lastError; });
  child.on("exit", (code) => {
    child = null;
    emit("ai:runtime", { exited: true, code });
    if (desired && restarts < 5) setTimeout(() => { restarts++; void start().catch(() => {}); }, Math.min(1000 * 2 ** restarts, 15000));
  });
  for (let i = 0; i < 30; i++) {
    if ((await version()) !== null) { restarts = 0; lastError = null; return; }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("Ollama did not become ready in time");
}

export function stop(): void {
  desired = false;
  child?.kill("SIGTERM");
  child = null;
}
