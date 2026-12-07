#!/usr/bin/env node
// Provision a local model for The Sanctuary. Usage:
//   node scripts/provision-model.mjs pull qwen2.5:7b
//   node scripts/provision-model.mjs gguf /path/to/model.gguf [name]   (fully offline)
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const [mode, arg, name = "sanctuary-qwen"] = process.argv.slice(2);
const run = (...a) => execFileSync("ollama", a, { stdio: "inherit" });
try { execFileSync("ollama", ["--version"], { stdio: "ignore" }); } catch { console.error("Ollama is not installed. See https://ollama.com/download"); process.exit(1); }
if (mode === "pull" && arg) run("pull", arg);
else if (mode === "gguf" && arg && fs.existsSync(arg)) {
  const mf = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "sanctuary-")), "Modelfile");
  fs.writeFileSync(mf, `FROM ${path.resolve(arg)}\n`);
  run("create", name, "-f", mf);
} else { console.error("Usage: provision-model.mjs pull <tag> | gguf <file.gguf> [name]"); process.exit(1); }
console.log(`Done. Select the model in the app under AI Engine.`);
