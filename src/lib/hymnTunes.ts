"use client";
import { useSyncExternalStore } from "react";
import { call } from "./rpc";
import type { Hymn } from "./pulpit";

/**
 * Turns the bundled public-domain hymn tunes (Open Hymnal MIDI, see resources/hymn-midi) into audio with a small organ synthesizer.
 * The result is a WAV blob URL, so hymns with a tune play through the same <audio> path as imported recordings. An imported
 * recording always wins; the tune is only the fallback.
 */
export interface TuneNote { t: number; d: number; n: number; v: number }

/** Minimal Standard MIDI File reader: note on/off (not the drum channel) and tempo changes, across all tracks. */
export function parseMidi(buf: Uint8Array): TuneNote[] {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const u32 = (o: number) => dv.getUint32(o);
  if (u32(0) !== 0x4d546864) throw new Error("Not a MIDI file");
  const nTracks = dv.getUint16(10); const division = dv.getUint16(12);
  if (division & 0x8000) throw new Error("SMPTE timing is not supported");
  const tempos: { tick: number; us: number }[] = [{ tick: 0, us: 500000 }];
  const raw: { on: number; off: number; n: number; v: number }[] = [];
  let pos = 14;
  for (let tr = 0; tr < nTracks && pos + 8 <= buf.length; tr++) {
    if (u32(pos) !== 0x4d54726b) break;
    const len = u32(pos + 4); let p = pos + 8; const end = Math.min(buf.length, p + len); pos = end;
    let tick = 0, run = 0; const open = new Map<number, { on: number; v: number }[]>();
    const varlen = () => { let v = 0, b: number; do { b = buf[p++]; v = (v << 7) | (b & 0x7f); } while (b & 0x80 && p < end); return v; };
    while (p < end) {
      tick += varlen();
      let st = buf[p];
      if (st < 0x80) st = run; else { p++; if (st < 0xf0) run = st; }
      if (st === 0xff) { const type = buf[p++]; const l = varlen(); if (type === 0x51 && l === 3) tempos.push({ tick, us: (buf[p] << 16) | (buf[p + 1] << 8) | buf[p + 2] }); p += l; continue; }
      if (st === 0xf0 || st === 0xf7) { p += varlen(); continue; }
      const kind = st & 0xf0, ch = st & 0x0f;
      if (kind === 0xc0 || kind === 0xd0) { p += 1; continue; }
      const a = buf[p++], b = buf[p++];
      if (ch === 9) continue;
      const key = (ch << 8) | a;
      if (kind === 0x90 && b > 0) { const q = open.get(key) ?? []; q.push({ on: tick, v: b }); open.set(key, q); }
      else if (kind === 0x80 || kind === 0x90) { const o = open.get(key)?.shift(); if (o) raw.push({ on: o.on, off: tick, n: a, v: o.v }); }
    }
    for (const [key, q] of open) for (const o of q) raw.push({ on: o.on, off: tick, n: key & 0xff, v: o.v });
  }
  tempos.sort((x, y) => x.tick - y.tick);
  const toSec = (tick: number) => { let s = 0, last = 0, us = tempos[0].us; for (const t of tempos) { if (t.tick > tick) break; s += ((t.tick - last) * us) / 1e6 / division; last = t.tick; us = t.us; } return s + ((tick - last) * us) / 1e6 / division; };
  return raw.map((r) => { const t = toSec(r.on); return { t, d: Math.max(0.05, toSec(r.off) - t), n: r.n, v: r.v }; }).sort((x, y) => x.t - y.t);
}

const RATE = 32000;
const PARTIALS: [number, number][] = [[1, 1], [2, 0.5], [3, 0.22], [4, 0.1], [0.5, 0.25]];

function wav(samples: Float32Array): Blob {
  const out = new DataView(new ArrayBuffer(44 + samples.length * 2));
  const str = (o: number, s: string) => [...s].forEach((c, i) => out.setUint8(o + i, c.charCodeAt(0)));
  str(0, "RIFF"); out.setUint32(4, 36 + samples.length * 2, true); str(8, "WAVEfmt "); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true);
  out.setUint32(24, RATE, true); out.setUint32(28, RATE * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true); str(36, "data"); out.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) out.setInt16(44 + i * 2, Math.max(-1, Math.min(1, samples[i])) * 0x7fff, true);
  return new Blob([out], { type: "audio/wav" });
}

/** Renders the notes with a soft pipe-organ-like timbre, a gentle compressor and a short room reverb. */
export async function renderTune(notes: TuneNote[]): Promise<{ url: string; durationSec: number }> {
  const last = notes.reduce((m, n) => Math.max(m, n.t + n.d), 0);
  const total = last + 3;
  const ctx = new OfflineAudioContext(1, Math.ceil(total * RATE), RATE);
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 4;
  const dry = ctx.createGain(); dry.gain.value = 0.8;
  const wet = ctx.createGain(); wet.gain.value = 0.3;
  const verb = ctx.createConvolver();
  const ir = ctx.createBuffer(1, Math.floor(RATE * 1.8), RATE); const d = ir.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2.5);
  verb.buffer = ir;
  comp.connect(dry).connect(ctx.destination); comp.connect(verb).connect(wet).connect(ctx.destination);
  for (const n of notes) {
    const f0 = 440 * Math.pow(2, (n.n - 69) / 12);
    const env = ctx.createGain(); const peak = (n.v / 127) * 0.09; const end = n.t + n.d;
    env.gain.setValueAtTime(0, n.t); env.gain.linearRampToValueAtTime(peak, n.t + 0.04); env.gain.setValueAtTime(peak, Math.max(n.t + 0.04, end)); env.gain.setTargetAtTime(0, Math.max(n.t + 0.04, end), 0.07);
    env.connect(comp);
    for (const [mult, amp] of PARTIALS) {
      const f = f0 * mult; if (f > 7000 || f < 28 || (mult === 0.5 && n.n < 45)) continue;
      const o = ctx.createOscillator(); o.frequency.value = f; const g = ctx.createGain(); g.gain.value = amp;
      o.connect(g).connect(env); o.start(n.t); o.stop(end + 0.6);
    }
  }
  const buf = await ctx.startRendering();
  return { url: URL.createObjectURL(wav(buf.getChannelData(0))), durationSec: Math.round(total) };
}

const cache = new Map<string, Promise<{ url: string; durationSec: number } | null>>();
function tune(slug: string) {
  let p = cache.get(slug);
  if (!p) {
    p = (async () => {
      const b64 = await call<string | null>("hymn.tune", { slug });
      if (!b64) return null;
      const bin = atob(b64); const bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return renderTune(parseMidi(bytes));
    })().catch(() => { cache.delete(slug); return null; });
    cache.set(slug, p);
  }
  return p;
}

export const TUNE_CREDIT = "Tune: public domain, Open Hymnal Project (openhymnal.org), played by the built-in organ.";

/** User preference: play the built-in organ tunes (default on). Recordings you import are unaffected. */
const KEY = "sanctuary.hymnTunes";
const subs = new Set<() => void>();
let enabled = (() => { try { return localStorage.getItem(KEY) !== "off"; } catch { return true; } })();
export const tunesEnabled = () => enabled;
export const onTunesChange = (l: () => void) => { subs.add(l); return () => { subs.delete(l); }; };
export function setTunesEnabled(on: boolean) { enabled = on; try { localStorage.setItem(KEY, on ? "on" : "off"); } catch { /* storage unavailable */ } subs.forEach((l) => l()); }
export const useTunesEnabled = () => useSyncExternalStore(onTunesChange, tunesEnabled, () => true);

export const isPlayable = (h: Hymn) => !!h.audioUrl || (enabled && !!h.hasTune);

/** Gives a hymn without a recording its synthesized tune as audioUrl; hymns with a recording or no tune are returned unchanged. */
export async function withTune(h: Hymn): Promise<Hymn> {
  if (h.audioUrl || !h.hasTune || !h.slug || !enabled) return h;
  const t = await tune(h.slug);
  return t ? { ...h, audioUrl: t.url, durationSec: t.durationSec, audioLicense: TUNE_CREDIT } : h;
}
