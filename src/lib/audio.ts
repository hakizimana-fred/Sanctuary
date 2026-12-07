"use client";
/**
 * Offline ambient sound engine. Sounds are synthesised with WebAudio (no audio files, no network).
 * Nothing plays until start() is called from a user gesture; every layer fades in/out.
 */
export type Layer = "rain" | "wind" | "forest" | "pad";
export const LAYERS: { id: Layer; label: string }[] = [
  { id: "rain", label: "Gentle rain" }, { id: "wind", label: "Soft wind" }, { id: "forest", label: "Forest ambience" }, { id: "pad", label: "Atmospheric pad" },
];
export const PRESETS: Record<string, Partial<Record<Layer, number>>> = {
  Garden: { forest: 0.5, wind: 0.2 }, "Upper Room": { pad: 0.45 }, Wilderness: { wind: 0.6 }, Mountain: { wind: 0.4, pad: 0.25 }, "Heavenly City": { pad: 0.55 }, Rainfall: { rain: 0.6 },
};

class Engine {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private gains = new Map<Layer, GainNode>();
  private volume = 0.6;

  private noise(ctx: AudioContext, kind: "white" | "brown"): AudioBufferSourceNode {
    const buf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; if (kind === "white") d[i] = w; else { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } }
    const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(); return s;
  }
  private build(layer: Layer): GainNode {
    const ctx = this.ctx!;
    const out = ctx.createGain(); out.gain.value = 0; out.connect(this.master);
    if (layer === "rain") { const f = ctx.createBiquadFilter(); f.type = "highpass"; f.frequency.value = 1200; const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 9000; this.noise(ctx, "white").connect(f); f.connect(lp); lp.connect(out); }
    if (layer === "wind") { const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 500; f.Q.value = 0.7; const lfo = ctx.createOscillator(); lfo.frequency.value = 0.08; const lg = ctx.createGain(); lg.gain.value = 300; lfo.connect(lg); lg.connect(f.frequency); lfo.start(); this.noise(ctx, "brown").connect(f); f.connect(out); }
    if (layer === "forest") { const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 700; this.noise(ctx, "brown").connect(f); f.connect(out); this.chirps(out); }
    if (layer === "pad") { for (const [freq, det] of [[130.81, -4], [196, 3], [261.63, -2], [329.63, 5]] as const) { const o = ctx.createOscillator(); o.type = "sine"; o.frequency.value = freq; o.detune.value = det; const g = ctx.createGain(); g.gain.value = 0.07; const lfo = ctx.createOscillator(); lfo.frequency.value = 0.05 + Math.random() * 0.05; const lg = ctx.createGain(); lg.gain.value = 0.04; lfo.connect(lg); lg.connect(g.gain); lfo.start(); o.connect(g); g.connect(out); o.start(); } }
    return out;
  }
  private chirps(dest: AudioNode) {
    const ctx = this.ctx!;
    const tick = () => {
      if (!this.ctx) return;
      const o = ctx.createOscillator(); const g = ctx.createGain(); o.type = "sine";
      const t = ctx.currentTime; const f = 2200 + Math.random() * 1800;
      o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.3, t + 0.08);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.02, t + 0.02); g.gain.linearRampToValueAtTime(0, t + 0.12);
      o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.15);
      setTimeout(tick, 2500 + Math.random() * 6000);
    };
    setTimeout(tick, 1500);
  }

  /** Must be called from a user gesture. */
  start() {
    if (this.ctx) return;
    this.ctx = new AudioContext();
    this.master = this.ctx.createGain(); this.master.gain.value = this.volume; this.master.connect(this.ctx.destination);
  }
  setLayer(layer: Layer, level: number, fadeSec = 2) {
    if (!this.ctx) this.start();
    const ctx = this.ctx!;
    let g = this.gains.get(layer);
    if (!g) { g = this.build(layer); this.gains.set(layer, g); }
    g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setTargetAtTime(level, ctx.currentTime, fadeSec / 3);
  }
  level(layer: Layer) { return this.gains.get(layer)?.gain.value ?? 0; }
  setVolume(v: number) { this.volume = v; if (this.ctx) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.1); }
  applyPreset(name: string) { const p = PRESETS[name] ?? {}; for (const l of LAYERS) this.setLayer(l.id, p[l.id] ?? 0); }
  /** Fades everything out, then releases the audio context. */
  stop(fadeSec = 2) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    this.master.gain.setTargetAtTime(0, ctx.currentTime, fadeSec / 3);
    setTimeout(() => { void ctx.close(); if (this.ctx === ctx) { this.ctx = null; this.gains.clear(); } }, fadeSec * 1000 + 200);
  }
  get playing() { return !!this.ctx; }
}
export const ambient = new Engine();
