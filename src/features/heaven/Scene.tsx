"use client";
import { useEffect, useRef } from "react";

export type EnvId = "garden" | "upper-room" | "wilderness" | "mountain" | "city";
interface P { x: number; y: number; r: number; v: number; ph: number }

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const mk = (n: number, rmax: number): P[] => Array.from({ length: n }, () => ({ x: Math.random(), y: Math.random(), r: rnd(0.6, rmax), v: rnd(0.2, 1), ph: rnd(0, 6.28) }));

function ridge(c: CanvasRenderingContext2D, w: number, h: number, base: number, amp: number, freq: number, phase: number, fill: string) {
  c.beginPath(); c.moveTo(0, h);
  for (let x = 0; x <= w; x += 8) c.lineTo(x, base + Math.sin(x * freq + phase) * amp + Math.sin(x * freq * 2.3 + phase * 1.7) * amp * 0.4);
  c.lineTo(w, h); c.closePath(); c.fillStyle = fill; c.fill();
}
function sky(c: CanvasRenderingContext2D, h: number, stops: [number, string][]) {
  const g = c.createLinearGradient(0, 0, 0, h); stops.forEach(([o, col]) => g.addColorStop(o, col)); c.fillStyle = g; c.fillRect(0, 0, 1e5, h);
}
function glow(c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, a: number) {
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, color.replace("A", String(a))); g.addColorStop(1, color.replace("A", "0")); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
}

/** Gentle, symbolic scenes drawn procedurally. No external assets; motion scales with `intensity` and stops with `still`. */
export function Scene({ env, intensity, still }: { env: EnvId; intensity: number; still: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const live = useRef({ intensity, still }); live.current = { intensity, still };
  useEffect(() => {
    const canvas = ref.current!; const c = canvas.getContext("2d")!;
    const parts = mk(env === "city" ? 90 : 60, env === "wilderness" ? 1.4 : 2.4);
    let raf = 0; let t0 = performance.now(); let tm = 0;
    const resize = () => { const d = Math.min(window.devicePixelRatio || 1, 2); canvas.width = canvas.clientWidth * d; canvas.height = canvas.clientHeight * d; c.setTransform(d, 0, 0, d, 0, 0); };
    resize(); window.addEventListener("resize", resize);
    const frame = (now: number) => {
      const { intensity: I, still: S } = live.current;
      tm += S ? 0 : (now - t0) / 1000; t0 = now;
      const w = canvas.clientWidth, h = canvas.clientHeight;
      c.clearRect(0, 0, w, h);
      const sp = 0.4 + I * 0.8; const a = 0.25 + I * 0.75;
      if (env === "garden") {
        sky(c, h, [[0, "#1d2b2a"], [0.55, "#47604a"], [1, "#c9b27a"]]); glow(c, w * 0.7, h * 0.35, h * 0.6, "rgba(255,226,160,A)", 0.35 * a);
        ridge(c, w, h, h * 0.62, 26, 0.004, tm * 0.02, "#2c4234"); ridge(c, w, h, h * 0.72, 22, 0.006, 2 + tm * 0.03, "#223629"); ridge(c, w, h, h * 0.84, 18, 0.009, 4 + tm * 0.04, "#182a20");
      } else if (env === "upper-room") {
        sky(c, h, [[0, "#0d0907"], [1, "#2a1b11"]]); c.fillStyle = "rgba(255,230,170,0.06)"; c.fillRect(w * 0.42, h * 0.1, w * 0.16, h * 0.42);
        [0.28, 0.5, 0.72].forEach((fx, i) => glow(c, w * fx, h * 0.62, h * (0.32 + 0.03 * Math.sin(tm * 3 * sp + i * 2) + 0.015 * Math.sin(tm * 7.3 + i)), "rgba(255,170,70,A)", 0.34 * a));
        c.fillStyle = "#1a110a"; c.fillRect(w * 0.15, h * 0.7, w * 0.7, h * 0.03);
      } else if (env === "wilderness") {
        sky(c, h, [[0, "#1a1522"], [0.5, "#6b4a3a"], [0.8, "#c98a55"], [1, "#a9703f"]]); glow(c, w * 0.25, h * 0.62, h * 0.5, "rgba(255,190,110,A)", 0.4 * a);
        ridge(c, w, h, h * 0.68, 30, 0.003, 1 + tm * 0.01, "#4d3427"); ridge(c, w, h, h * 0.8, 26, 0.005, 3 + tm * 0.015, "#35241b"); ridge(c, w, h, h * 0.9, 14, 0.008, 5, "#241810");
      } else if (env === "mountain") {
        sky(c, h, [[0, "#0b1224"], [0.6, "#2b3a5c"], [1, "#a8b4c9"]]);
        ridge(c, w, h, h * 0.5, 60, 0.0028, 0.5, "#2a3550"); ridge(c, w, h, h * 0.62, 50, 0.0035, 2 + tm * 0.01, "#1f2942"); ridge(c, w, h, h * 0.76, 38, 0.005, 4, "#141c30");
        for (let i = 0; i < 3; i++) { const y = h * (0.58 + i * 0.1) + Math.sin(tm * 0.2 * sp + i) * 8; const g = c.createLinearGradient(0, y - 30, 0, y + 30); g.addColorStop(0, "rgba(200,210,230,0)"); g.addColorStop(0.5, `rgba(200,210,230,${0.08 * a})`); g.addColorStop(1, "rgba(200,210,230,0)"); c.fillStyle = g; c.fillRect(((tm * 6 * sp * (i + 1)) % w) - w, y - 30, w * 2, 60); }
      } else {
        sky(c, h, [[0, "#070b1c"], [0.6, "#1b2a55"], [1, "#d7b872"]]);
        c.save(); c.translate(w / 2, h * 0.78); for (let i = 0; i < 14; i++) { c.rotate((Math.PI * 2) / 14 + Math.sin(tm * 0.05 * sp) * 0.0006); c.fillStyle = `rgba(255,228,160,${0.035 * a})`; c.beginPath(); c.moveTo(0, 0); c.lineTo(-30, -h); c.lineTo(30, -h); c.fill(); } c.restore();
        glow(c, w / 2, h * 0.78, h * 0.6, "rgba(255,222,150,A)", 0.5 * a);
        c.fillStyle = "rgba(20,24,50,0.9)"; for (let i = 0; i < 9; i++) { const bw = w * 0.05; c.fillRect(w * 0.2 + i * bw * 1.25, h * 0.84 - ((i * 37) % 5) * 12, bw, h * 0.2); }
      }
      // drifting particles
      for (const p of parts) {
        const drift = env === "wilderness" ? [1, 0.1] : env === "garden" || env === "upper-room" ? [0.1, -0.35] : [0.05, -0.2];
        const x = ((p.x + tm * 0.01 * sp * p.v * drift[0] * 10) % 1 + 1) % 1, y = ((p.y + tm * 0.01 * sp * p.v * drift[1] * 4) % 1 + 1) % 1;
        const tw = 0.5 + 0.5 * Math.sin(tm * 0.8 + p.ph);
        c.fillStyle = `rgba(255,236,190,${(0.08 + 0.4 * tw) * a * p.v})`; c.beginPath(); c.arc(x * w + Math.sin(tm * 0.3 + p.ph) * 12, y * h, p.r, 0, 6.28); c.fill();
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, [env]);
  return <canvas ref={ref} className="absolute inset-0 h-full w-full" aria-hidden />;
}
