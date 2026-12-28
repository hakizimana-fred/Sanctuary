"use client";
import { call } from "@/lib/rpc";

/**
 * Positions a narrated passage in the stereo/3D field at the object it describes. Audio is fetched as bytes over IPC and
 * decoded with Web Audio (a media element would play silence across origins in dev). If the offline voice is not installed
 * the system voice is used instead, which the browser cannot position, and the caller is told.
 */
let ctx: AudioContext | null = null;
let current: AudioBufferSourceNode | null = null;

export function stopSpatial() {
  try { current?.stop(); } catch { /* already stopped */ }
  current = null;
  window.speechSynthesis?.cancel();
}

export async function speakAt(text: string, x: number, y: number, onEnd: () => void): Promise<"spatial" | "system"> {
  stopSpatial();
  try {
    const r = await call<{ mime: string; b64: string }>("unseen.narrateData", { text });
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") await ctx.resume();
    const bin = atob(r.b64); const bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const buf = await ctx.decodeAudioData(bytes.buffer);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const p = ctx.createPanner(); p.panningModel = "HRTF"; p.distanceModel = "inverse"; p.refDistance = 1;
    p.positionX.value = ((x - 50) / 50) * 3; p.positionY.value = ((50 - y) / 50) * 1.5; p.positionZ.value = -1.5;
    src.connect(p); p.connect(ctx.destination); src.onended = () => { if (current === src) { current = null; onEnd(); } };
    current = src; src.start();
    return "spatial";
  } catch {
    if (!("speechSynthesis" in window)) { onEnd(); return "system"; }
    const u = new SpeechSynthesisUtterance(text); u.lang = "en-US"; u.rate = 0.9; u.onend = onEnd; u.onerror = onEnd;
    window.speechSynthesis.speak(u);
    return "system";
  }
}
