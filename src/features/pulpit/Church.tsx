"use client";
import { BookOpen, Bookmark, Headphones, Maximize2, Minimize2, Pause, Play, Repeat1, SkipBack, SkipForward, Volume2, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Passage } from "@/components/scripture/Passage";
import { call } from "@/lib/rpc";
import { setTunesEnabled, useTunesEnabled } from "@/lib/hymnTunes";
import { engine, fmtTime, getSermon, useEngine, type Sermon } from "@/lib/pulpit";
import { useSettings } from "@/stores/settings";

/** One-point-perspective nave drawn in SVG: timber ceiling, pews either side of the aisle, a stained-glass apse and a pulpit. No images, no network. */
function Nave({ glow, reduce }: { glow: boolean; reduce: boolean }) {
  const VX = 800, VY = 360;
  const rows = Array.from({ length: 9 }, (_, d) => d).reverse();
  const sc = (d: number) => 1 / (1 + d * 0.5);
  const pane = ["#8c2f2a", "#b9852e", "#2f5d86", "#5a8a58", "#a65a2a", "#6b3f7a"];
  const cells: { x: number; y: number; w: number; h: number; c: string }[] = [];
  for (let r = 0; r < 7; r++) for (let c = 0; c < 4; c++) cells.push({ x: VX - 96 + c * 48, y: 78 + r * 36, w: 46, h: 34, c: pane[(r * 3 + c * 5 + (r % 2)) % pane.length] });
  return (
    <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden>
      <defs>
        <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0d0b09" /><stop offset="1" stopColor="#241a12" /></linearGradient>
        <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2b1d12" /><stop offset="1" stopColor="#0f0a06" /></linearGradient>
        <radialGradient id="apse" cx="50%" cy="38%" r="55%"><stop offset="0" stopColor="#e7b866" stopOpacity="0.55" /><stop offset="0.5" stopColor="#8a5a22" stopOpacity="0.18" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
        <linearGradient id="ray" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f3d594" stopOpacity="0.30" /><stop offset="1" stopColor="#f3d594" stopOpacity="0" /></linearGradient>
        <linearGradient id="wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5b3b21" /><stop offset="1" stopColor="#2c1b0e" /></linearGradient>
        <radialGradient id="vignette" cx="50%" cy="48%" r="75%"><stop offset="0.5" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.8" /></radialGradient>
        <filter id="soft"><feGaussianBlur stdDeviation="5" /></filter>
      </defs>
      <rect width="1600" height="900" fill="url(#wall)" />
      {/* ceiling beams converging on the vanishing point */}
      {[-760, -520, -300, 300, 520, 760].map((x) => <line key={x} x1={VX + x * 2.4} y1="0" x2={VX + x * 0.28} y2={VY - 60} stroke="#1c130b" strokeWidth="14" opacity="0.9" />)}
      {[0, 1, 2, 3].map((d) => <rect key={d} x={VX - 360 * sc(d)} y={VY - 60 - 330 * sc(d)} width={720 * sc(d)} height={14 * sc(d) + 3} fill="#21170e" />)}
      {/* apse wall + window */}
      <rect x={VX - 190} y="40" width="380" height="330" fill="#15100b" />
      <path d={`M ${VX - 105} 330 V 150 Q ${VX - 105} 62 ${VX} 56 Q ${VX + 105} 62 ${VX + 105} 150 V 330 Z`} fill="#0a0806" />
      <clipPath id="arch"><path d={`M ${VX - 96} 322 V 152 Q ${VX - 96} 72 ${VX} 66 Q ${VX + 96} 72 ${VX + 96} 152 V 322 Z`} /></clipPath>
      <g clipPath="url(#arch)" opacity={glow ? 0.92 : 0.7} style={reduce ? undefined : { animation: "pulpitGlow 9s ease-in-out infinite" }}>
        {cells.map((c, i) => <rect key={i} x={c.x} y={c.y} width={c.w} height={c.h} fill={c.c} />)}
        <circle cx={VX} cy="150" r="26" fill="#f0c36a" /><path d={`M ${VX} 124 V 176 M ${VX - 26} 150 H ${VX + 26}`} stroke="#3a2410" strokeWidth="5" />
        {[...Array(5)].map((_, i) => <line key={`h${i}`} x1={VX - 100} x2={VX + 100} y1={102 + i * 48} y2={102 + i * 48} stroke="#120d08" strokeWidth="4" />)}
        {[...Array(3)].map((_, i) => <line key={`v${i}`} x1={VX - 48 + i * 48} x2={VX - 48 + i * 48} y1="60" y2="330" stroke="#120d08" strokeWidth="4" />)}
      </g>
      <path d={`M ${VX - 96} 322 V 152 Q ${VX - 96} 72 ${VX} 66 Q ${VX + 96} 72 ${VX + 96} 152 V 322 Z`} fill="none" stroke="#6b4a26" strokeWidth="7" />
      <rect x="0" y="0" width="1600" height="900" fill="url(#apse)" />
      {/* side windows, foreshortened */}
      {[-1, 1].map((side) => [0, 1, 2].map((k) => {
        const s = sc(k * 1.6 + 0.4);
        const cx = VX + side * (880 * s + 60), top = VY - 230 * s - 40, bot = VY - 40 * s;
        return <g key={`${side}${k}`} opacity={0.75}><path d={`M ${cx - 24 * s * 3} ${bot} V ${top + 40 * s * 3} Q ${cx} ${top - 20 * s * 3} ${cx + 24 * s * 3} ${top + 40 * s * 3} V ${bot} Z`} fill={pane[(k + (side > 0 ? 2 : 0)) % pane.length]} opacity="0.55" stroke="#4a3320" strokeWidth={3 * s + 1} /></g>;
      }))}
      {/* floor */}
      <polygon points={`0,${VY + 120} ${VX},${VY + 70} 1600,${VY + 120} 1600,900 0,900`} fill="url(#floor)" />
      {[...Array(11)].map((_, i) => <line key={i} x1={VX + (i - 5) * 18} y1={VY + 72} x2={VX + (i - 5) * 290} y2="900" stroke="#3a2815" strokeWidth="1.5" opacity="0.5" />)}
      {/* aisle runner */}
      <polygon points={`${VX - 20},${VY + 72} ${VX + 20},${VY + 72} ${VX + 150},900 ${VX - 150},900`} fill="#4a1d1a" opacity="0.55" />
      {/* light falling down the aisle */}
      <polygon points={`${VX - 70},${VY + 72} ${VX + 70},${VY + 72} ${VX + 420},900 ${VX - 420},900`} fill="url(#ray)" opacity={glow ? 1 : 0.6} />
      {/* pews */}
      {rows.map((d) => {
        const s = sc(d), base = VY + 70 + 470 * s * 0.99 - 8;
        return [-1, 1].map((side) => {
          const inner = 150 * s, outer = 640 * s, h = 175 * s;
          const x = side < 0 ? VX - outer - inner : VX + inner;
          const w = outer;
          return (
            <g key={`${d}${side}`} opacity={0.35 + 0.65 * s}>
              <rect x={x} y={base - h} width={w} height={h} rx={5 * s} fill="url(#wood)" stroke="#120b06" strokeWidth={1.5} />
              <rect x={x} y={base - h} width={w} height={h * 0.2} rx={5 * s} fill="#6b4627" />
              <rect x={x} y={base - h * 0.35} width={w} height={h * 0.07} fill="#120b06" opacity="0.6" />
            </g>
          );
        });
      })}
      {/* pulpit */}
      <ellipse cx={VX} cy={VY + 112} rx="120" ry="14" fill="#000" opacity="0.45" filter="url(#soft)" />
      <g>
        <path d={`M ${VX - 60} ${VY + 106} L ${VX - 46} ${VY + 6} H ${VX + 46} L ${VX + 60} ${VY + 106} Z`} fill="url(#wood)" stroke="#120b06" strokeWidth="2" />
        <path d={`M ${VX - 50} ${VY + 6} L ${VX - 62} ${VY - 14} H ${VX + 62} L ${VX + 50} ${VY + 6} Z`} fill="#6b4627" stroke="#120b06" strokeWidth="2" />
        <path d={`M ${VX - 30} ${VY - 12} L ${VX} ${VY - 26} L ${VX + 30} ${VY - 12}`} fill="#d9c9a0" stroke="#7a6840" strokeWidth="1.5" opacity="0.9" />
        <path d={`M ${VX - 14} ${VY + 38} h 28 M ${VX} ${VY + 24} v 28`} stroke="#c8a24f" strokeWidth="3" opacity="0.7" />
      </g>
      {/* candles */}
      {[-150, 150].map((x) => <g key={x}><rect x={VX + x - 3} y={VY + 62} width="6" height="34" fill="#e8dcc2" /><ellipse cx={VX + x} cy={VY + 56} rx="5" ry="9" fill="#ffd27a" style={reduce ? undefined : { animation: "pulpitFlame 2.6s ease-in-out infinite" }} /><circle cx={VX + x} cy={VY + 56} r="46" fill="#ffb347" opacity="0.10" /></g>)}
      <rect width="1600" height="900" fill="url(#vignette)" />
    </svg>
  );
}

const STYLE = `@keyframes pulpitGlow{0%,100%{opacity:.78}50%{opacity:.95}}@keyframes pulpitFlame{0%,100%{transform:scale(1,1)}40%{transform:scale(.94,1.08)}70%{transform:scale(1.04,.96)}}`;

export function Church({ sermonId, onExit }: { sermonId: number; onExit: () => void }) {
  const reduce = useSettings((s) => s.settings.reduceMotion);
  const st = useEngine();
  const tunes = useTunesEnabled();
  const root = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<"listen" | "study">("listen");
  const [ui, setUi] = useState(true);
  const [full, setFull] = useState(false);
  const [note, setNote] = useState("");
  const idle = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const wake = () => { setUi(true); clearTimeout(idle.current); idle.current = setTimeout(() => setUi(false), 4000); };

  useEffect(() => { void getSermon(sermonId).then((s) => engine.load(s)); wake(); return () => { clearTimeout(idle.current); engine.pause(); }; }, [sermonId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === "TEXTAREA" || (e.target as HTMLElement).tagName === "INPUT") return;
      if (e.key === " ") { e.preventDefault(); engine.toggle(); } else if (e.key === "ArrowRight") engine.next(); else if (e.key === "ArrowLeft") engine.prev();
      else if (e.key === "Escape" && !document.fullscreenElement) onExit(); else if (e.key.toLowerCase() === "f") void toggleFull();
      wake();
    };
    const fs = () => setFull(!!document.fullscreenElement);
    window.addEventListener("keydown", k); document.addEventListener("fullscreenchange", fs);
    return () => { window.removeEventListener("keydown", k); document.removeEventListener("fullscreenchange", fs); if (document.fullscreenElement) void document.exitFullscreen().catch(() => {}); };
  }); // eslint-disable-line react-hooks/exhaustive-deps
  const toggleFull = async () => { if (document.fullscreenElement) await document.exitFullscreen().catch(() => {}); else await root.current?.requestFullscreen?.().catch(() => {}); };

  const s = st.sermon;
  const sec = s?.sections[st.index];
  const hymn = sec?.kind === "hymn" ? sec.hymn : null;
  const frac = st.total ? Math.min(1, st.elapsed / st.total) : 0;
  const refs = useMemo(() => s?.scripture ?? [], [s]);
  const addNote = async (kind: "note" | "bookmark") => {
    if (!s || !sec) return;
    await call("pulpit.note.add", { sermonId: s.id, sectionId: sec.id, kind, body: kind === "note" ? note : sec.heading || sec.label });
    setNote(""); engine.refresh();
  };

  return (
    <div ref={root} onMouseMove={wake} className="fixed inset-0 z-50 overflow-hidden bg-black text-ivory" style={{ cursor: ui ? "default" : "none" }}>
      <style>{STYLE}</style>
      <Nave glow={st.playing} reduce={reduce} />

      {/* top bar */}
      <div className={`absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-3 bg-gradient-to-b from-black/80 to-transparent px-5 py-4 transition-opacity duration-700 ${ui ? "opacity-100" : "pointer-events-none opacity-0"}`}>
        <div className="min-w-0">
          <p className="meta">{s?.kind === "service" ? "AI-generated devotional service" : "AI-generated sermon"} · {s?.voice.name}</p>
          <h2 className="truncate font-serif text-2xl text-ivory">{s?.title ?? "…"}</h2>
        </div>
        <div className="flex items-center gap-1.5">
          <button onClick={() => setMode("listen")} className={`flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs ${mode === "listen" ? "border-gold/60 text-gold" : "border-line/20 text-ivory/70"}`}><Headphones className="h-3.5 w-3.5" />Listening</button>
          <button onClick={() => setMode("study")} className={`flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs ${mode === "study" ? "border-gold/60 text-gold" : "border-line/20 text-ivory/70"}`}><BookOpen className="h-3.5 w-3.5" />Study</button>
          <button onClick={() => void toggleFull()} aria-label="Toggle fullscreen" className="rounded-md border border-line/20 p-1.5 text-ivory/70 hover:text-gold">{full ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}</button>
          <button onClick={onExit} aria-label="Leave the church" className="rounded-md border border-line/20 p-1.5 text-ivory/70 hover:text-gold"><X className="h-4 w-4" /></button>
        </div>
      </div>

      {/* listening mode: calm, minimal text over the nave */}
      {mode === "listen" && (
        <div className="absolute inset-x-0 bottom-44 z-10 mx-auto max-w-2xl px-6 text-center">
          <p className="meta mb-2">{sec ? (hymn ? "Worship interlude" : sec.label) : ""}</p>
          {hymn ? (
            <>
              <h3 className="font-serif text-4xl text-gold drop-shadow">{hymn.title}</h3>
              <p className="mt-1 text-sm text-ivory/70">{[hymn.author, hymn.artist, hymn.album].filter(Boolean).join(" · ")}</p>
              {!hymn.audioUrl && !hymn.hasTune && <p className="mt-2 text-xs text-ivory/50">No recording attached; the hymn text is being read aloud.</p>}
              {hymn.hasTune && (!hymn.audioUrl || hymn.audioLicense.startsWith("Tune:")) && <p className="mt-2 text-xs text-ivory/50">Organ tune, public domain (Open Hymnal Project).</p>}
            </>
          ) : (
            <h3 className="font-serif text-3xl text-ivory/95 drop-shadow">{sec?.kind === "scripture" && sec.ref ? sec.ref : sec?.heading && sec.heading !== sec.label ? sec.heading : ""}</h3>
          )}
          {st.waiting && <p className="mt-3 animate-pulse text-sm text-gold/80">Preparing this section’s voice… {st.generating ? `(${st.generating.done}/${st.generating.total})` : ""}</p>}
          {st.error && <p className="mt-3 text-sm text-red-300">{st.error}</p>}
        </div>
      )}

      {/* study mode */}
      {mode === "study" && s && (
        <div className="absolute bottom-40 right-4 top-16 z-10 flex w-[min(520px,46vw)] flex-col gap-3 overflow-hidden rounded-xl border border-gold/20 bg-black/70 p-4 backdrop-blur-md">
          <div className="flex items-baseline justify-between"><p className="meta">{sec?.label}</p>{sec?.ref && <span className="font-serif text-gold">{sec.ref}</span>}</div>
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-1 font-serif text-lg leading-relaxed text-ivory/90">
            {sec && (sec.kind === "hymn" ? <pre className="whitespace-pre-wrap font-serif text-base">{sec.body}</pre> : sec.body.replace(/\[pause\]|\[beat\]/gi, "").split(/\n\s*\n/).map((p, i) => <p key={i}>{p}</p>))}
            {sec?.ref && sec.kind !== "scripture" && <div className="rounded-lg border border-line/15 p-3 text-base"><Passage refStr={sec.ref} /></div>}
          </div>
          {!!s.keyLessons.length && <div><p className="meta mb-1">Key points</p><ul className="list-disc space-y-0.5 pl-5 text-sm text-ivory/80">{s.keyLessons.map((k, i) => <li key={i}>{k}</li>)}</ul></div>}
          {!!refs.length && <div className="flex flex-wrap gap-1.5">{refs.map((r) => <span key={r} className="rounded border border-gold/30 px-1.5 py-0.5 font-mono text-[11px] text-gold/90">{r}</span>)}</div>}
          <div className="flex gap-2">
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note on this section…" className="min-w-0 flex-1 rounded-md border border-line/20 bg-charcoal/70 px-2 py-1.5 text-sm" onKeyDown={(e) => e.key === "Enter" && note.trim() && void addNote("note")} />
            <button onClick={() => note.trim() && void addNote("note")} className="rounded-md border border-line/20 px-2 text-xs text-ivory/80 hover:text-gold">Add</button>
            <button onClick={() => void addNote("bookmark")} aria-label="Bookmark this section" className="rounded-md border border-line/20 px-2 text-ivory/80 hover:text-gold"><Bookmark className="h-4 w-4" /></button>
          </div>
        </div>
      )}

      {/* controls */}
      <div className={`absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/90 via-black/60 to-transparent px-6 pb-5 pt-10 transition-opacity duration-700 ${ui || !st.playing ? "opacity-100" : "pointer-events-none opacity-0"}`}>
        <div className="mx-auto max-w-4xl">
          <div className="mb-1 flex justify-between font-mono text-[11px] text-ivory/60"><span>{fmtTime(st.elapsed)}</span><span>Session {fmtTime(st.sessionSeconds)}</span><span>{fmtTime(st.total)}</span></div>
          <div role="slider" aria-label="Sermon progress" aria-valuenow={Math.round(frac * 100)} className="mb-3 h-1.5 w-full overflow-hidden rounded bg-ivory/15" onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); const target = ((e.clientX - r.left) / r.width) * st.total; let acc = 0; const durs = s?.sections.map((x) => (x.kind === "hymn" && st.skipMusic ? 0 : x.speechMs / 1000 || (x.hymn?.durationSec ?? 0) || 60)) ?? []; for (let i = 0; i < durs.length; i++) { acc += durs[i]; if (target <= acc) { engine.jump(i); break; } } }}>
            <div className="h-full bg-gold/80" style={{ width: `${frac * 100}%` }} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5">
              <button onClick={() => engine.prev()} aria-label="Previous section" className="rounded-full p-2 text-ivory/80 hover:text-gold"><SkipBack className="h-5 w-5" /></button>
              <button onClick={() => engine.repeat()} aria-label="Repeat section" className="rounded-full p-2 text-ivory/80 hover:text-gold"><Repeat1 className="h-5 w-5" /></button>
              <button onClick={() => engine.toggle()} aria-label={st.playing ? "Pause" : "Play"} className="rounded-full border border-gold/60 bg-gold/10 p-3 text-gold hover:bg-gold/20">{st.playing ? <Pause className="h-6 w-6" /> : <Play className="h-6 w-6" />}</button>
              <button onClick={() => engine.next()} aria-label="Skip section" className="rounded-full p-2 text-ivory/80 hover:text-gold"><SkipForward className="h-5 w-5" /></button>
            </div>
            <div className="min-w-0 flex-1 text-center text-xs text-ivory/60">
              <span className="font-serif text-base text-ivory/90">{hymn ? hymn.title : sec?.heading || sec?.label}</span>
              <span className="ml-2">section {st.index + 1} / {s?.sections.length ?? 0}</span>
              {refs.length > 0 && <span className="ml-3 hidden text-gold/80 md:inline">{refs.slice(0, 3).join(" · ")}</span>}
            </div>
            <div className="flex items-center gap-3 text-xs text-ivory/70">
              <label className="flex items-center gap-1.5"><Volume2 className="h-4 w-4" /><input type="range" min={0} max={1} step={0.05} value={st.volume} onChange={(e) => engine.setVolume(Number(e.target.value))} aria-label="Voice volume" className="w-20" /></label>
              <label className="flex items-center gap-1.5" title="Hymn volume">♪<input type="range" min={0} max={1} step={0.05} value={st.musicVolume} onChange={(e) => engine.setMusicVolume(Number(e.target.value))} aria-label="Hymn volume" className="w-16" /></label>
              <label className="flex items-center gap-1" title="Play the built-in public-domain organ tune for hymns without a recording"><input type="checkbox" checked={tunes} onChange={(e) => setTunesEnabled(e.target.checked)} />Organ tunes</label>
              <label className="flex items-center gap-1"><input type="checkbox" checked={st.skipMusic} onChange={(e) => engine.setSkipMusic(e.target.checked)} />Skip hymns</label>
            </div>
          </div>
          {st.generating && <p className="mt-2 text-center text-[11px] text-ivory/45">Preparing voice in the background · {st.generating.done}/{st.generating.total} sections</p>}
        </div>
      </div>
    </div>
  );
}

export type { Sermon };
