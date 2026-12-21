#!/usr/bin/env node
// One-time provisioning of the Virtual Pulpit's offline voice engine (Piper neural TTS, MIT/GPL, runs on CPU).
// Needs internet ONCE to fetch the engine and voices; afterwards everything runs offline.
//   node scripts/provision-tts.mjs            install engine + the five pastor voices
//   node scripts/provision-tts.mjs --check    report what is installed
// Installs into ~/.local/share/sanctuary/tts (override with SANCTUARY_TTS_DIR).
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const dir = process.env.SANCTUARY_TTS_DIR ?? path.join(os.homedir(), ".local/share/sanctuary/tts");
const voicesDir = path.join(dir, "voices");
const py = path.join(dir, "venv/bin/python");
// General American English voices from rhasspy/piper-voices (each voice's licence is in its .onnx.json "dataset"/MODEL_CARD).
export const VOICES = ["ryan/high", "joe/medium", "bryce/medium", "hfc_female/medium", "kristin/medium"];
const base = "https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US";

if (process.argv.includes("--check")) {
  const eng = fs.existsSync(py) && (() => { try { execFileSync(py, ["-c", "import piper"], { stdio: "ignore" }); return true; } catch { return false; } })();
  console.log(`engine: ${eng ? "installed" : "missing"}`);
  for (const v of VOICES) { const [n, q] = v.split("/"); console.log(`voice ${n}-${q}: ${fs.existsSync(path.join(voicesDir, `en_US-${n}-${q}.onnx`)) ? "ok" : "missing"}`); }
  process.exit(0);
}

fs.mkdirSync(voicesDir, { recursive: true });
if (!fs.existsSync(py)) execFileSync("python3", ["-m", "venv", path.join(dir, "venv")], { stdio: "inherit" });
try { execFileSync(py, ["-c", "import piper"], { stdio: "ignore" }); } catch { execFileSync(py, ["-m", "pip", "install", "--default-timeout=180", "--retries", "15", "piper-tts"], { stdio: "inherit" }); }

for (const v of VOICES) {
  const [n, q] = v.split("/");
  for (const ext of [".onnx", ".onnx.json"]) {
    const file = path.join(voicesDir, `en_US-${n}-${q}${ext}`);
    if (fs.existsSync(file)) continue;
    console.log(`Downloading ${path.basename(file)} …`);
    // curl resumes interrupted downloads (-C -) and retries, which matters on slow or flaky links
    for (let t = 0; ; t++) {
      try { execFileSync("curl", ["-fsSL", "-C", "-", "--retry", "5", "--retry-delay", "3", "-o", `${file}.part`, `${base}/${n}/${q}/en_US-${n}-${q}${ext}`], { stdio: "inherit" }); break; }
      catch (e) { if (t >= 30) throw e; }
    }
    fs.renameSync(`${file}.part`, file);
  }
}
console.log(`Done. Voice engine ready in ${dir}`);
