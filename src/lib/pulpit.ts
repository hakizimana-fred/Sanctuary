"use client";
import { useSyncExternalStore } from "react";
import { onTunesChange, tunesEnabled, withTune } from "./hymnTunes";
import { call } from "./rpc";

export interface Hymn { id: number; slug: string | null; title: string; author: string; year: number | null; collection: string | null; themes: string; lyrics: string; lyricsLicense: string; audioUrl: string | null; artist: string; album: string; durationSec: number; audioLicense: string; favorite: boolean; bundled: boolean; hasTune?: boolean }
export interface Section { id: number; idx: number; kind: string; label: string; heading: string; body: string; ref: string | null; hymn: Hymn | null; speechUrl: string | null; speechMs: number; needsSpeech: boolean }
export interface Voice { id: string; name: string; gender: string; description: string; installed: boolean }
export interface Note { id: number; sectionId: number | null; kind: string; body: string; at: string }
export interface Sermon {
  id: number; kind: "sermon" | "service"; title: string; subject: string; message: string; delivery: string; voice: Voice; speed: number; targetMinutes: number; wordCount: number; durationSec: number;
  status: string; progress: string; createdAt: string; model: string | null; keyLessons: string[]; questions: string[]; scripture: string[]; notes: Note[]; sections: Section[];
  validation: { verified?: string[]; removed?: string[]; unverifiedQuotes?: string[] };
}
export interface SermonRow { id: number; kind: string; title: string; subject: string; voice: string; durationSec: number; wordCount: number; status: string; progress: string; createdAt: string; audioReady: boolean; hymns: string }

export const getSermon = (id: number) => call<Sermon>("pulpit.sermon", { id });
export const fmtTime = (s: number) => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60); const x = s % 60; return `${h ? h + ":" + String(m).padStart(2, "0") : m}:${String(x).padStart(2, "0")}`; };
export const fmtMin = (s: number) => (s >= 3600 ? `${Math.floor(s / 3600)} h ${Math.round((s % 3600) / 60)} min` : `${Math.max(1, Math.round(s / 60))} min`);

/**
 * Shared playback engine for sermons, services and hymn interludes. Two <audio> elements alternate so a hymn can fade in
 * while the previous element fades out. The engine is a module singleton: playback survives tab changes inside the Pulpit.
 */
export interface EngineState {
  sermon: Sermon | null; index: number; playing: boolean; waiting: boolean; error: string | null; position: number; duration: number; elapsed: number; total: number;
  volume: number; musicVolume: number; skipMusic: boolean; sessionSeconds: number; generating: { done: number; total: number } | null;
}

const FADE_MS = 1400;
class Engine {
  private els: HTMLAudioElement[] = typeof Audio === "undefined" ? [] : [new Audio(), new Audio()];
  private cur = 0;
  private listeners = new Set<() => void>();
  private durations: number[] = [];
  private session = 0;
  private timer: ReturnType<typeof setInterval> | null = null;
  private reported = 0;
  s: EngineState = { sermon: null, index: 0, playing: false, waiting: false, error: null, position: 0, duration: 0, elapsed: 0, total: 0, volume: 0.9, musicVolume: 0.7, skipMusic: false, sessionSeconds: 0, generating: null };

  constructor() {
    if (typeof window === "undefined") return;
    for (const el of this.els) {
      el.preload = "auto";
      el.addEventListener("timeupdate", () => { if (el === this.el) this.tick(); });
      el.addEventListener("ended", () => { if (el === this.el) void this.advance(1, true); });
      el.addEventListener("error", () => { if (el === this.el && el.src) { this.patch({ error: "This audio file could not be played.", playing: false }); } });
    }
    window.sanctuary?.onEvent((name, d) => {
      if ((name === "pulpit:section" || name === "pulpit:progress") && this.s.sermon && (d as { sermonId: number }).sermonId === this.s.sermon.id && this.s.sermon.status === "writing") { void this.refresh(); return; }
      const e = d as { sermonId: number; sectionId?: number; state?: string; done?: number; total?: number; error?: string };
      if (name !== "pulpit:audio" || !this.s.sermon || e.sermonId !== this.s.sermon.id) return;
      if (e.state === "error") this.patch({ error: e.error ?? "Speech generation failed", waiting: false, generating: null });
      else this.patch({ generating: e.total && (e.done ?? 0) < e.total ? { done: e.done ?? 0, total: e.total } : null });
      if (e.state === "ready" || e.state === "skip") void this.refresh();
    });
    window.addEventListener("beforeunload", () => this.report());
    onTunesChange(() => { const s = this.s.sermon; if (s) { this.recompute(s); this.prefetchTunes(s); } });
  }
  private get el() { return this.els[this.cur]; }
  subscribe = (l: () => void) => { this.listeners.add(l); return () => { this.listeners.delete(l); }; };
  getSnapshot = () => this.s;
  private patch(p: Partial<EngineState>) { this.s = { ...this.s, ...p }; this.listeners.forEach((l) => l()); }

  /** Hymn tunes are rendered lazily (never blocking a sermon from opening) and remembered here by hymn id. */
  private tunes = new Map<number, Hymn>();
  private hymnOf(sec: Section) { const h = sec.hymn; return h ? (tunesEnabled() && this.tunes.get(h.id)) || h : null; }
  private prefetchTunes(sermon: Sermon) {
    void (async () => {
      for (const sec of sermon.sections) {
        const h = sec.hymn; if (!h || h.audioUrl || !h.hasTune || this.tunes.has(h.id) || !tunesEnabled()) continue;
        const r = await withTune(h); if (r.audioUrl) { this.tunes.set(h.id, r); if (this.s.sermon?.id === sermon.id) this.recompute(this.s.sermon); }
      }
    })();
  }
  private itemUrl(sec: Section) { return sec.kind === "hymn" && this.hymnOf(sec)?.audioUrl ? this.hymnOf(sec)!.audioUrl : sec.speechUrl; }
  private itemMs(sec: Section) { return sec.kind === "hymn" && this.hymnOf(sec)?.audioUrl ? (this.hymnOf(sec)!.durationSec || 240) * 1000 : sec.speechMs || (sec.kind === "hymn" ? 240000 : (sec.body.split(/\s+/).length / 150) * 60000); }
  private skipped(sec: Section) { return sec.kind === "hymn" && this.s.skipMusic; }
  private recompute(sermon: Sermon) {
    this.durations = sermon.sections.map((x) => (this.skipped(x) ? 0 : this.itemMs(x) / 1000));
    this.patch({ total: this.durations.reduce((a, b) => a + b, 0) });
  }

  async load(sermon: Sermon, startIndex = 0) {
    this.stopAll();
    this.session = 0; this.reported = 0;
    this.patch({ sermon, index: startIndex, playing: false, waiting: false, error: null, position: 0, duration: 0, elapsed: 0, sessionSeconds: 0 });
    this.recompute(sermon);
    this.prepare();
    this.prefetchTunes(sermon);
  }
  /** Asks main to render any missing speech, front-loading the section about to be played. */
  prepare(priorityIdx = this.s.index, force = false) {
    const s = this.s.sermon; if (!s) return;
    const sec = s.sections[priorityIdx];
    if (sec) void call("pulpit.audio.prepare", { sermonId: s.id, sectionId: sec.id, force, priority: true }).catch(() => {});
    void call("pulpit.audio.prepare", { sermonId: s.id }).catch(() => {});
  }
  async refresh() {
    const s = this.s.sermon; if (!s) return;
    const fresh = await getSermon(s.id).catch(() => null); if (!fresh) return;
    this.patch({ sermon: fresh }); this.recompute(fresh); this.prefetchTunes(fresh);
    if (this.s.waiting && this.s.playing) void this.startItem(this.s.index, false);
  }

  private startTimer() {
    if (this.timer) return;
    this.timer = setInterval(() => { if (this.s.playing && !this.s.waiting) { this.session++; this.patch({ sessionSeconds: this.session }); } }, 1000);
  }
  private tick() {
    const el = this.el; const dur = isFinite(el.duration) ? el.duration : this.s.duration;
    let before = 0; for (let i = 0; i < this.s.index; i++) before += this.durations[i] ?? 0;
    this.patch({ position: el.currentTime, duration: dur, elapsed: before + el.currentTime });
    const sec = this.s.sermon?.sections[this.s.index];
    if (sec?.kind === "hymn" && dur && dur - el.currentTime < FADE_MS / 1000 && !this.fadingOut) { this.fadingOut = true; this.ramp(el, 0, FADE_MS); }
  }
  private fadingOut = false;
  private ramp(el: HTMLAudioElement, to: number, ms: number, done?: () => void) {
    const from = el.volume, t0 = performance.now();
    const step = () => {
      const k = Math.min(1, (performance.now() - t0) / ms);
      el.volume = Math.max(0, Math.min(1, from + (to - from) * k));
      if (k < 1) requestAnimationFrame(step); else done?.();
    };
    step();
  }
  private targetVol(sec?: Section) { return sec?.kind === "hymn" ? this.s.musicVolume : this.s.volume; }

  private async startItem(i: number, fade: boolean) {
    const s = this.s.sermon; if (!s) return;
    const sec = s.sections[i];
    if (sec?.kind === "hymn" && sec.hymn?.hasTune && tunesEnabled() && !sec.hymn.audioUrl && !this.tunes.has(sec.hymn.id) && !this.skipped(sec)) { // tune still rendering: wait for just this one
      this.patch({ index: i, waiting: true, error: null });
      const r = await withTune(sec.hymn); if (r.audioUrl) this.tunes.set(sec.hymn.id, r);
      if (this.s.index !== i || !this.s.playing) return;
    }
    if (!sec) { if (s.status === "writing") this.patch({ index: i, waiting: true, error: null }); else this.finish(); return; }
    if (this.skipped(sec) || (!sec.needsSpeech && !this.itemUrl(sec))) { await this.advance(1, false); return; }
    const url = this.itemUrl(sec);
    if (!url) { this.patch({ index: i, waiting: true, error: null }); this.prepare(i); return; }
    const prev = this.el; this.cur = 1 - this.cur; const el = this.el;
    this.fadingOut = false;
    el.src = url; el.volume = fade && sec.kind === "hymn" ? 0 : this.targetVol(sec); el.currentTime = 0;
    this.patch({ index: i, waiting: false, error: null, position: 0, duration: 0 });
    this.recompute(s);
    try { await el.play(); } catch { this.patch({ playing: false, error: "Playback was blocked; press play." }); return; }
    if (fade && sec.kind === "hymn") this.ramp(el, this.targetVol(sec), FADE_MS);
    if (prev.src && !prev.paused) this.ramp(prev, 0, FADE_MS, () => prev.pause());
  }
  private async advance(dir: 1 | -1, _natural: boolean) {
    const s = this.s.sermon; if (!s) return;
    let i = this.s.index + dir;
    while (s.sections[i] && this.skipped(s.sections[i])) i += dir;
    if (i >= s.sections.length) { if (s.status === "writing") { this.els.forEach((e) => e.pause()); this.patch({ index: s.sections.length, waiting: true }); } else this.finish(); return; }
    if (i < 0) i = 0;
    const next = s.sections[i];
    await this.startItem(i, next.kind === "hymn" || s.sections[this.s.index]?.kind === "hymn"); // crossfade only around music
  }
  private finish() {
    this.els.forEach((e) => e.pause());
    this.patch({ playing: false, waiting: false, index: Math.max(0, (this.s.sermon?.sections.length ?? 1) - 1) });
    this.report();
  }
  private report() { const s = this.s.sermon; if (s && this.session - this.reported >= 10) { void call("pulpit.played", { sermonId: s.id, seconds: this.session - this.reported }).catch(() => {}); this.reported = this.session; } }

  // ---- controls
  async play() { if (!this.s.sermon) return; this.patch({ playing: true }); this.startTimer(); if (this.el.src && this.el.paused && !this.s.waiting && this.el.currentTime > 0) { try { await this.el.play(); } catch { /* ignored */ } } else await this.startItem(this.s.index, false); }
  pause() { this.els.forEach((e) => e.pause()); this.patch({ playing: false }); this.report(); }
  toggle() { return this.s.playing ? this.pause() : this.play(); }
  next() { void this.advance(1, false); if (!this.s.playing) this.patch({ playing: true }); }
  prev() { if (this.el.currentTime > 4) { this.el.currentTime = 0; return; } void this.advance(-1, false); }
  repeat() { this.el.currentTime = 0; if (this.s.playing) void this.el.play(); }
  jump(i: number) { this.patch({ playing: true }); this.startTimer(); void this.startItem(i, false); }
  seek(frac: number) { const d = this.el.duration; if (isFinite(d)) this.el.currentTime = d * frac; }
  setVolume(v: number) { this.patch({ volume: v }); const sec = this.s.sermon?.sections[this.s.index]; if (sec?.kind !== "hymn") this.el.volume = v; }
  setMusicVolume(v: number) { this.patch({ musicVolume: v }); const sec = this.s.sermon?.sections[this.s.index]; if (sec?.kind === "hymn") this.el.volume = v; }
  setSkipMusic(b: boolean) { this.patch({ skipMusic: b }); if (this.s.sermon) this.recompute(this.s.sermon); }
  stopAll() { this.els.forEach((e) => { e.pause(); e.removeAttribute("src"); e.load(); }); this.report(); this.patch({ playing: false }); }
  unload() { this.stopAll(); this.patch({ sermon: null, index: 0, position: 0, duration: 0, elapsed: 0, total: 0, waiting: false, error: null, generating: null }); }
}

export const engine = new Engine();
export const useEngine = () => useSyncExternalStore(engine.subscribe, engine.getSnapshot, engine.getSnapshot);
