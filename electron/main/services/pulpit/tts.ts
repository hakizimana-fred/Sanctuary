import { app } from "electron";
import { spawn, execFile, type ChildProcessWithoutNullStreams } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { VOICES, type PastorVoice } from "../../../shared/pulpit";

/**
 * Offline speech: Piper neural TTS driven through one long-lived Python worker (so each voice model loads once).
 * Provisioned once by scripts/provision-tts.mjs; afterwards nothing touches the network.
 */
export const pulpitDir = () => path.join(app.getPath("userData"), "pulpit");
export const audioDir = () => { const d = path.join(pulpitDir(), "audio"); fs.mkdirSync(d, { recursive: true }); return d; };
export const hymnDir = () => { const d = path.join(pulpitDir(), "hymns"); fs.mkdirSync(d, { recursive: true }); return d; };
/** URL the renderer uses for a file inside pulpitDir(); served (with Range support) by the app:// handler. */
export const mediaUrl = (rel: string) => `app://sanctuary/__media/${rel.split(path.sep).map(encodeURIComponent).join("/")}`;

export function ttsHome(): string {
  const cands = [process.env.SANCTUARY_TTS_DIR, path.join(app.getPath("userData"), "tts"), path.join(os.homedir(), ".local/share/sanctuary/tts")].filter(Boolean) as string[];
  return cands.find((d) => fs.existsSync(path.join(d, "venv/bin/python"))) ?? cands[cands.length - 1];
}
const python = () => path.join(ttsHome(), "venv/bin/python");
const modelFile = (v: PastorVoice) => path.join(ttsHome(), "voices", `${v.model}.onnx`);

let engineOk: boolean | null = null;
const run = (cmd: string, args: string[]) => new Promise<{ ok: boolean; out: string }>((res) => execFile(cmd, args, { timeout: 20000 }, (e, so, se) => res({ ok: !e, out: so + se })));
export const ffmpegAvailable = () => run("ffmpeg", ["-version"]).then((r) => r.ok);

export async function ttsStatus() {
  if (engineOk === null || !engineOk) engineOk = fs.existsSync(python()) && (await run(python(), ["-c", "import piper"])).ok;
  return {
    engine: engineOk ? "piper" : null, home: ttsHome(), ffmpeg: await ffmpegAvailable(),
    voices: VOICES.map((v) => ({ ...v, installed: engineOk === true && fs.existsSync(modelFile(v)) })),
    help: engineOk ? null : "Voice engine not installed. Run once (needs internet only for this step):  node scripts/provision-tts.mjs",
  };
}

// ---- worker ----
const WORKER = `import sys, json, wave
from piper import PiperVoice
try:
    from piper import SynthesisConfig
except Exception:
    SynthesisConfig = None
voices = {}
def load(m):
    if m not in voices:
        if len(voices) >= 2: voices.pop(next(iter(voices)))
        voices[m] = PiperVoice.load(m)
    return voices[m]
for line in sys.stdin:
    r = json.loads(line)
    try:
        v = load(r["model"])
        with wave.open(r["out"], "wb") as w:
            if SynthesisConfig is not None:
                v.synthesize_wav(r["text"], w, syn_config=SynthesisConfig(length_scale=r["length_scale"]))
            else:
                v.synthesize_wav(r["text"], w, length_scale=r["length_scale"])
        sys.__stdout__.write(json.dumps({"id": r["id"], "ok": True}) + "\\n"); sys.__stdout__.flush()
    except Exception as e:
        sys.__stdout__.write(json.dumps({"id": r["id"], "ok": False, "err": str(e)}) + "\\n"); sys.__stdout__.flush()
`;
let proc: ChildProcessWithoutNullStreams | null = null;
let buf = "";
const waiting = new Map<number, { ok: () => void; fail: (e: Error) => void }>();
let seq = 0;

function worker(): ChildProcessWithoutNullStreams {
  if (proc) return proc;
  const file = path.join(ttsHome(), "worker.py");
  fs.writeFileSync(file, WORKER);
  const p = spawn(python(), [file], { stdio: ["pipe", "pipe", "pipe"] });
  p.stdout.on("data", (d: Buffer) => {
    buf += d.toString();
    let i: number;
    while ((i = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, i); buf = buf.slice(i + 1);
      try { const m = JSON.parse(line) as { id: number; ok: boolean; err?: string }; const w = waiting.get(m.id); waiting.delete(m.id); if (w) m.ok ? w.ok() : w.fail(new Error(m.err ?? "synthesis failed")); } catch { /* library noise on stdout */ }
    }
  });
  p.stderr.on("data", () => { /* piper logs progress to stderr */ });
  p.on("exit", () => { proc = null; for (const [, w] of waiting) w.fail(new Error("Voice engine stopped")); waiting.clear(); });
  proc = p;
  return p;
}
export function stopTts(): void { proc?.kill(); proc = null; }

function synthWav(voice: PastorVoice, text: string, lengthScale: number, out: string): Promise<void> {
  return new Promise((ok, fail) => {
    const id = ++seq;
    waiting.set(id, { ok, fail });
    worker().stdin.write(JSON.stringify({ id, model: modelFile(voice), text, length_scale: lengthScale, out }) + "\n");
  });
}

// ---- text preparation ----
const ORD = ["", "First", "Second", "Third"];
/** Makes reference-style text read naturally ("1 Cor 13:4-7" -> "First Corinthians 13, verses 4 through 7") and strips markup. */
export function speakable(t: string): string {
  return t
    .replace(/\*\*|__|`|#+\s?/g, "")
    .replace(/\b([1-3])\s+(Samuel|Kings|Chronicles|Corinthians|Thessalonians|Timothy|Peter|John)\b/g, (_m, n: string, b: string) => `${ORD[+n]} ${b}`)
    .replace(/\b(\d{1,3}):(\d{1,3})\s*[-–]\s*(\d{1,3})\b/g, "$1, verses $2 through $3")
    .replace(/\b(\d{1,3}):(\d{1,3})\b/g, "$1, verse $2")
    .replace(/\s*[—–]\s*/g, ", ")
    .replace(/\s+/g, " ").trim();
}

type Piece = { text: string } | { pause: number };
const PAUSES: Record<string, { para: number; lead: number; tail: number; scale: number }> = {
  scripture: { para: 750, lead: 700, tail: 1100, scale: 1.08 }, prayer: { para: 1000, lead: 900, tail: 1400, scale: 1.12 }, closing_prayer: { para: 1000, lead: 900, tail: 1600, scale: 1.12 },
  benediction: { para: 900, lead: 800, tail: 1800, scale: 1.1 }, reflection: { para: 1100, lead: 700, tail: 1200, scale: 1.05 },
};
const DEFAULT_PAUSE = { para: 650, lead: 500, tail: 900, scale: 1 };

/** Splits section text into spoken pieces. `[pause]` and `[beat]` in the text are honoured as SSML-style breaks. */
export function toPieces(kind: string, body: string): Piece[] {
  const p = PAUSES[kind] ?? DEFAULT_PAUSE;
  const out: Piece[] = [{ pause: p.lead }];
  const paras = body.split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean);
  paras.forEach((para, pi) => {
    const segs = para.split(/(\[pause\]|\[beat\])/i);
    for (const s of segs) {
      if (/^\[pause\]$/i.test(s)) { out.push({ pause: 900 }); continue; }
      if (/^\[beat\]$/i.test(s)) { out.push({ pause: 450 }); continue; }
      const sentences = speakable(s).match(/[^.!?]+[.!?]+["')\]]*|[^.!?]+$/g) ?? [];
      let cur = "";
      for (const sen of sentences) {
        if ((cur + sen).length > 360 && cur) { out.push({ text: cur.trim() }); cur = ""; }
        cur += sen + " ";
      }
      if (cur.trim()) out.push({ text: cur.trim() });
    }
    if (pi < paras.length - 1) out.push({ pause: p.para });
  });
  out.push({ pause: p.tail });
  return out;
}

// ---- WAV helpers (Piper emits 16-bit mono PCM) ----
function readWav(file: string): { rate: number; pcm: Buffer } {
  const b = fs.readFileSync(file);
  let o = 12, rate = 22050, pcm = Buffer.alloc(0);
  while (o + 8 <= b.length) {
    const id = b.toString("ascii", o, o + 4), n = b.readUInt32LE(o + 4);
    if (id === "fmt ") rate = b.readUInt32LE(o + 12);
    if (id === "data") { pcm = b.subarray(o + 8, Math.min(b.length, o + 8 + n)); break; }
    o += 8 + n + (n & 1);
  }
  return { rate, pcm };
}
function writeWav(file: string, rate: number, chunks: Buffer[]): void {
  const len = chunks.reduce((a, c) => a + c.length, 0);
  const h = Buffer.alloc(44);
  h.write("RIFF", 0); h.writeUInt32LE(36 + len, 4); h.write("WAVEfmt ", 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write("data", 36); h.writeUInt32LE(len, 40);
  fs.writeFileSync(file, Buffer.concat([h, ...chunks]));
}

export const voiceById = (id: string) => VOICES.find((v) => v.id === id) ?? VOICES[0];
export const audioHash = (voiceId: string, speed: number, kind: string, body: string) =>
  crypto.createHash("sha1").update(`v3|${voiceById(voiceId).model}|${speed.toFixed(2)}|${kind}|${body}`).digest("hex").slice(0, 20);

export interface Rendered { file: string; durationMs: number; bytes: number }

/** Renders one section to an audio file (mp3 when ffmpeg exists, else wav) inside the audio cache. */
export async function renderSection(kind: string, body: string, voiceId: string, speed: number, hash: string, onPiece?: (done: number, total: number) => void): Promise<Rendered> {
  const voice = voiceById(voiceId);
  const st = await ttsStatus();
  if (!st.engine) throw new Error(st.help ?? "Voice engine not installed");
  if (!st.voices.find((v) => v.id === voice.id)?.installed) throw new Error(`Voice model ${voice.model} is not installed. Run: node scripts/provision-tts.mjs`);
  const p = PAUSES[kind] ?? DEFAULT_PAUSE;
  const pieces = toPieces(kind, body);
  const spoken = pieces.filter((x): x is { text: string } => "text" in x);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "pulpit-"));
  try {
    const lengthScale = (voice.lengthScale * p.scale) / Math.max(0.5, speed);
    const chunks: Buffer[] = [];
    let rate = 22050, n = 0;
    for (const piece of pieces) {
      if ("pause" in piece) { chunks.push(Buffer.alloc(Math.round((rate * piece.pause) / 1000) * 2)); continue; }
      const f = path.join(tmp, `${n}.wav`);
      await synthWav(voice, piece.text, lengthScale, f);
      const w = readWav(f); rate = w.rate; chunks.push(w.pcm);
      onPiece?.(++n, spoken.length);
    }
    const wav = path.join(tmp, "out.wav");
    writeWav(wav, rate, chunks);
    const durationMs = Math.round((chunks.reduce((a, c) => a + c.length, 0) / 2 / rate) * 1000);
    let file = path.join(audioDir(), `${hash}.mp3`);
    const enc = st.ffmpeg ? await run("ffmpeg", ["-y", "-loglevel", "error", "-i", wav, "-ac", "1", "-codec:a", "libmp3lame", "-q:a", "5", file]) : { ok: false, out: "" };
    if (!enc.ok) { file = path.join(audioDir(), `${hash}.wav`); fs.copyFileSync(wav, file); }
    return { file: path.basename(file), durationMs, bytes: fs.statSync(file).size };
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}

/** Renders a short sample line for the voice picker. */
export async function renderSample(voiceId: string, speed: number): Promise<Rendered> {
  const text = "Grace and peace to you. Today we will open the Scriptures together, slowly and carefully, and ask what they say to us.";
  return renderSection("sample", text, voiceId, speed, audioHash(voiceId, speed, "sample", text));
}
