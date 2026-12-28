/**
 * Procedural 2D scenes for the immersive experiences: plain canvas, no assets, no WebGL, so they run on modest hardware.
 * Colours are deliberately restrained (charcoal and midnight with measured gold). `t` is seconds of scene time and stops when paused.
 */
export type Draw = (c: CanvasRenderingContext2D, w: number, h: number, t: number) => void;

const grad = (c: CanvasRenderingContext2D, h: number, stops: [number, string][]) => { const g = c.createLinearGradient(0, 0, 0, h); stops.forEach(([o, col]) => g.addColorStop(o, col)); c.fillStyle = g; c.fillRect(0, 0, 1e5, h); };
const glow = (c: CanvasRenderingContext2D, x: number, y: number, r: number, rgb: string, a: number) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
const dot = (c: CanvasRenderingContext2D, x: number, y: number, r: number, col: string) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill(); };
const line = (c: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, col: string, wd = 1) => { c.strokeStyle = col; c.lineWidth = wd; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };

/** Fixed star field so frames are stable (no flicker from re-randomising). */
const STARS = (() => { let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; return Array.from({ length: 90 }, () => [r(), r(), r() * 6.28, 0.4 + r() * 1.2] as const); })();
const stars = (c: CanvasRenderingContext2D, w: number, h: number, t: number, limit = 1, a = 0.5) => { for (const [x, y, p, r] of STARS) if (y < limit) dot(c, x * w, y * h, r, `rgba(232,224,210,${a * (0.5 + 0.5 * Math.sin(t * 0.6 + p))})`); };

export const SCENES: Record<string, Draw> = {
  "throne-room": (c, w, h, t) => {
    grad(c, h, [[0, "#07070e"], [0.5, "#120f1c"], [1, "#0c1417"]]);
    stars(c, w, h, t, 0.6, 0.35);
    glow(c, w / 2, h * 0.24, h * 0.55, "198,165,107", 0.35 + 0.05 * Math.sin(t * 0.5));
    c.strokeStyle = "rgba(90,160,120,0.35)"; c.lineWidth = 3; c.beginPath(); c.ellipse(w / 2, h * 0.26, h * 0.2, h * 0.13, 0, Math.PI, 0); c.stroke(); // rainbow like an emerald
    c.fillStyle = "rgba(232,224,210,0.55)"; c.fillRect(w / 2 - 14, h * 0.2, 28, h * 0.1); // seat
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; dot(c, w / 2 + Math.cos(a) * w * 0.33, h * 0.5 + Math.sin(a) * h * 0.2, 3, "rgba(198,165,107,0.5)"); } // elders on their seats
    for (const a of [0, 1.57, 3.14, 4.71]) dot(c, w / 2 + Math.cos(a) * w * 0.14, h * 0.5 + Math.sin(a) * h * 0.1, 5, "rgba(232,224,210,0.5)");
    for (let i = 0; i < 7; i++) { const x = w * (0.4 + i * 0.033); dot(c, x, h * 0.27 + Math.sin(t * 3 + i) * 2, 2.5, "rgba(255,180,90,0.8)"); } // seven lamps
    const sea = c.createLinearGradient(0, h * 0.66, 0, h); sea.addColorStop(0, "rgba(120,180,190,0.16)"); sea.addColorStop(1, "rgba(20,40,50,0.5)"); c.fillStyle = sea; c.fillRect(0, h * 0.66, w, h * 0.34);
    for (let i = 0; i < 9; i++) line(c, w * 0.1, h * (0.7 + i * 0.03), w * 0.9, h * (0.7 + i * 0.03), `rgba(200,225,230,${0.05 + 0.03 * Math.sin(t + i)})`);
  },
  "new-jerusalem": (c, w, h, t) => {
    grad(c, h, [[0, "#070b1c"], [0.55, "#1b2a55"], [1, "#6a5a3a"]]);
    stars(c, w, h, t, 0.45, 0.4);
    glow(c, w / 2, h * 0.5, h * 0.7, "255,222,150", 0.3 + 0.04 * Math.sin(t * 0.4));
    const s = Math.min(w * 0.36, h * 0.5), x0 = w / 2 - s / 2, y0 = h * 0.22;
    c.strokeStyle = "rgba(220,190,120,0.7)"; c.lineWidth = 2; c.strokeRect(x0, y0, s, s * 0.85);
    for (let side = 0; side < 4; side++) for (let k = 1; k <= 3; k++) { const f = k / 4; const [gx, gy] = [[x0 + s * f, y0], [x0 + s, y0 + s * 0.85 * f], [x0 + s * f, y0 + s * 0.85], [x0, y0 + s * 0.85 * f]][side]; dot(c, gx, gy, 4, "rgba(255,248,230,0.85)"); } // twelve gates
    c.strokeStyle = "rgba(150,200,230,0.5)"; c.lineWidth = 3; c.beginPath(); c.moveTo(w / 2, y0 + s * 0.4); c.bezierCurveTo(w / 2 + 30, h * 0.75, w * 0.62, h * 0.85, w * 0.72, h); c.stroke(); // river
    line(c, w / 2, h * 0.9, w / 2, h * 0.5, "rgba(255,230,170,0.18)", 40);
    dot(c, w * 0.76, h * 0.5, 14, "rgba(90,140,90,0.5)"); line(c, w * 0.76, h * 0.52, w * 0.76, h * 0.68, "rgba(120,90,60,0.6)", 3);
  },
  "heavenly-journey": (c, w, h, t) => {
    grad(c, h, [[0, "#05060d"], [0.5, "#161a2c"], [1, "#2c2a3a"]]);
    stars(c, w, h, t, 0.7, 0.5);
    for (let i = 0; i < 5; i++) { const y = h * (0.25 + i * 0.14); const off = ((t * (6 + i * 3)) % (w * 1.4)) - w * 0.2; const g = c.createLinearGradient(0, y - 25, 0, y + 25); g.addColorStop(0, "rgba(190,200,225,0)"); g.addColorStop(0.5, `rgba(190,200,225,${0.07 + i * 0.01})`); g.addColorStop(1, "rgba(190,200,225,0)"); c.fillStyle = g; c.fillRect(off - w, y - 25, w * 1.6, 50); }
    glow(c, w * 0.64, h * 0.28, h * 0.35, "230,200,130", 0.25);
    line(c, w * 0.26, h * 0.7, w * 0.26, h * 0.12, "rgba(232,224,210,0.15)", 6);
    c.strokeStyle = "rgba(200,170,110,0.35)"; c.strokeRect(w * 0.58, h * 0.2, w * 0.12, h * 0.16);
    glow(c, w * 0.82, h * 0.74, h * 0.3, "160,60,40", 0.18 + 0.04 * Math.sin(t * 1.3));
  },
  "seven-heavens": (c, w, h, t) => {
    const cols = ["#1c2438", "#161b2c", "#1a2230", "#2a2c30", "#1c1a26", "#171626", "#2a2418"];
    const bh = h / 7;
    for (let i = 0; i < 7; i++) { c.fillStyle = cols[i]; c.fillRect(0, h - (i + 1) * bh, w, bh + 1); line(c, 0, h - i * bh, w, h - i * bh, "rgba(198,165,107,0.2)"); }
    stars(c, w, h, t, 1, 0.25);
    glow(c, w / 2, h * 0.09, h * 0.3, "255,235,190", 0.35);
    dot(c, w * (0.25 + 0.5 * ((t * 0.01) % 1)), h - 3.5 * bh, 9, "rgba(255,210,120,0.85)"); dot(c, w * (0.75 - 0.5 * ((t * 0.008) % 1)), h - 3.5 * bh, 6, "rgba(220,225,235,0.7)"); // sun and moon in the fourth heaven
    for (let i = 0; i < 30; i++) dot(c, w * ((i * 37) % 100) / 100, h - 0.6 * bh + Math.sin(t + i) * 3, 1.5, "rgba(230,240,255,0.5)"); // first heaven: snow and dew
  },
  "visions-of-enoch": (c, w, h, t) => {
    grad(c, h, [[0, "#05060c"], [1, "#101420"]]);
    glow(c, w / 2, h * 0.22, h * 0.6, "255,240,200", 0.3 + 0.04 * Math.sin(t * 0.7));
    for (let i = 0; i < 3; i++) { const k = 1 - i * 0.28; const bw = w * 0.7 * k, bh = h * 0.8 * k; c.strokeStyle = `rgba(190,215,235,${0.35 - i * 0.07})`; c.lineWidth = 2; c.strokeRect(w / 2 - bw / 2, h * 0.9 - bh, bw, bh); }
    for (let i = 0; i < 26; i++) { const x = w * 0.15 + (i / 26) * w * 0.7; const fl = 6 + 8 * Math.abs(Math.sin(t * 3 + i * 1.7)); line(c, x, h * 0.9, x + Math.sin(t * 2 + i) * 3, h * 0.9 - fl, "rgba(255,150,60,0.55)", 2); }
    c.fillStyle = "rgba(232,224,210,0.65)"; c.fillRect(w / 2 - 12, h * 0.24, 24, h * 0.08);
    for (const dx of [-26, 26]) { c.strokeStyle = "rgba(255,230,160,0.55)"; c.beginPath(); c.arc(w / 2 + dx, h * 0.3, 8, 0, 6.28); c.stroke(); } // wheels
  },
  "egyptian-afterlife": (c, w, h, t) => {
    grad(c, h, [[0, "#1a1209"], [0.55, "#4a3519"], [1, "#6b4f27"]]);
    const gold = "rgba(214,176,100,0.85)";
    for (let i = 0; i < 42; i++) dot(c, w * (0.1 + (i / 41) * 0.8), h * 0.12, 3, "rgba(232,205,150,0.7)"); // forty-two assessors
    const bx = w * 0.4, by = h * 0.55, tilt = Math.sin(t * 0.6) * 0.015;
    line(c, bx, by - h * 0.2, bx, by + h * 0.2, gold, 4); // post
    c.save(); c.translate(bx, by - h * 0.18); c.rotate(tilt); line(c, -w * 0.12, 0, w * 0.12, 0, gold, 4);
    for (const s of [-1, 1]) { line(c, s * w * 0.12, 0, s * w * 0.12, h * 0.1, gold, 1); c.strokeStyle = gold; c.beginPath(); c.arc(s * w * 0.12, h * 0.1, w * 0.04, 0, Math.PI); c.stroke(); } c.restore();
    c.fillStyle = "rgba(232,224,210,0.8)"; c.beginPath(); c.moveTo(bx + w * 0.12, by - h * 0.12); c.lineTo(bx + w * 0.12 + 4, by - h * 0.02); c.lineTo(bx + w * 0.12 - 4, by - h * 0.02); c.fill(); // feather
    c.fillStyle = "rgba(60,36,20,0.8)"; c.fillRect(w * 0.82, h * 0.28, w * 0.08, h * 0.26); // Osiris' throne
    glow(c, w * 0.86, h * 0.4, h * 0.3, "255,220,140", 0.2);
    for (let i = 0; i < 22; i++) { const x = w * (0.74 + (i / 22) * 0.22); line(c, x, h * 0.9, x + Math.sin(t * 0.8 + i) * 3, h * 0.7, "rgba(110,150,70,0.7)", 1.5); } // Field of Reeds
    line(c, 0, h * 0.92, w, h * 0.92, "rgba(232,205,150,0.2)");
  },
  watchers: (c, w, h, t) => {
    grad(c, h, [[0, "#06060c"], [0.5, "#14101a"], [1, "#1a1410"]]);
    stars(c, w, h, t, 0.5, 0.45);
    c.fillStyle = "#0b0a0e"; c.beginPath(); c.moveTo(0, h); c.lineTo(w * 0.3, h * 0.55); c.lineTo(w * 0.5, h * 0.36); c.lineTo(w * 0.7, h * 0.55); c.lineTo(w, h); c.closePath(); c.fill(); // Hermon
    for (let i = 0; i < 12; i++) { const k = (t * 0.07 + i / 12) % 1; const x = w * (0.2 + 0.6 * ((i * 0.37) % 1)); const y = h * (0.08 + k * 0.32); dot(c, x, y, 2.4, `rgba(255,190,110,${0.8 * (1 - k)})`); line(c, x, y, x, y - 18, `rgba(255,190,110,${0.3 * (1 - k)})`); } // descending lights
    glow(c, w / 2, h * 0.36, h * 0.3, "198,165,107", 0.18 + 0.04 * Math.sin(t));
    for (let i = 0; i < 4; i++) dot(c, w * (0.62 + i * 0.07), h * 0.66, 5 + (i % 2) * 2, "rgba(60,50,40,0.9)"); // giants as dark masses
    dot(c, w / 2, h * 0.78, 4, "rgba(232,224,210,0.7)"); // Enoch
  },
  ezekiel: (c, w, h, t) => {
    grad(c, h, [[0, "#0a0a14"], [0.5, "#161225"], [1, "#0e1a1c"]]);
    glow(c, w / 2, h * 0.14, h * 0.5, "198,165,107", 0.4 + 0.06 * Math.sin(t * 0.6));
    for (let i = 0; i < 5; i++) { const y = h * (0.1 + i * 0.03) + Math.sin(t + i) * 3; line(c, w * 0.2, y, w * 0.8, y, `rgba(255,150,70,${0.12 + 0.05 * Math.sin(t * 2 + i)})`, 2); } // storm and fire
    c.fillStyle = "rgba(100,150,220,0.55)"; c.fillRect(w / 2 - 22, h * 0.19, 44, h * 0.06); // sapphire throne
    c.fillStyle = "rgba(120,170,200,0.08)"; c.fillRect(w * 0.22, h * 0.3, w * 0.56, h * 0.07); // crystal expanse
    for (const [fx, fy] of [[0.3, 0.46], [0.7, 0.46], [0.36, 0.6], [0.64, 0.6]]) { dot(c, w * fx, h * fy, 7, "rgba(232,224,210,0.45)"); for (const s of [-1, 1]) line(c, w * fx, h * fy, w * fx + s * 22, h * fy - 8, "rgba(232,224,210,0.35)", 2); }
    for (const [wx, wy] of [[0.7, 0.56], [0.3, 0.7]]) { for (const r of [18, 12]) { c.strokeStyle = "rgba(198,165,107,0.5)"; c.beginPath(); c.arc(w * wx, h * wy, r, t * 0.4, t * 0.4 + 6.28); c.stroke(); } c.strokeStyle = "rgba(198,165,107,0.35)"; c.beginPath(); c.arc(w * wx, h * wy, 15, 0, 6.28); c.stroke(); }
  },
};
