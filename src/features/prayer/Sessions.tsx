"use client";
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { Passage } from "@/components/scripture/Passage";
import { Button, GlassPanel, inputCls } from "@/components/ui";
import { AmbientControls } from "@/components/ui/AmbientControls";
import { ambient } from "@/lib/audio";
import { call } from "@/lib/rpc";

export const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

const STAGES = [
  { id: "lectio", name: "Lectio — Read", help: "Read the passage slowly, perhaps aloud. Notice a word or phrase that stands out. Read it again." },
  { id: "meditatio", name: "Meditatio — Reflect", help: "Turn the words over. What does this text say? Where does it touch your life? Avoid forcing a ‘message’." },
  { id: "oratio", name: "Oratio — Respond", help: "Respond in your own words: thanks, confession, questions, petition." },
  { id: "contemplatio", name: "Contemplatio — Rest", help: "Be still. Let go of words and simply rest in quiet." },
] as const;

export function Lectio() {
  const [ref, setRef] = useState("Psalm 23:1-4");
  const [mins, setMins] = useState([3, 4, 4, 5]);
  const [stage, setStage] = useState(-1); const [left, setLeft] = useState(0); const [running, setRunning] = useState(false);
  const [notes, setNotes] = useState<string[]>(["", "", "", ""]); const [saved, setSaved] = useState(false); const elapsed = useRef(0);
  const begin = () => { setStage(0); setLeft(mins[0] * 60); setRunning(true); elapsed.current = 0; setSaved(false); };
  const next = () => { if (stage >= 3) return setRunning(false); setStage(stage + 1); setLeft(mins[stage + 1] * 60); };
  useEffect(() => { if (!running) return; const t = setTimeout(() => { elapsed.current++; if (left <= 1) { stage >= 3 ? setRunning(false) : next(); } else setLeft(left - 1); }, 1000); return () => clearTimeout(t); });
  const finished = stage === 3 && !running && left <= 1;
  const save = async () => { await call("session.save", { kind: "lectio", minutes: Math.round(elapsed.current / 60), passageRef: ref, notes: STAGES.map((s, i) => notes[i] && `${s.name}\n${notes[i]}`).filter(Boolean).join("\n\n") }); setSaved(true); ambient.stop(); };
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="space-y-4"><Passage refStr={ref} />
        {stage < 0 ? (
          <GlassPanel className="space-y-3 p-5"><label className="block text-xs text-ivory/60">Passage<input value={ref} onChange={(e) => setRef(e.target.value)} className={`${inputCls} mt-1`} /></label>
            <div className="grid grid-cols-4 gap-2 text-xs">{STAGES.map((s, i) => <label key={s.id} className="text-ivory/60">{s.id}<input type="number" min={1} max={30} value={mins[i]} onChange={(e) => setMins(mins.map((m, j) => (j === i ? Math.max(1, Number(e.target.value)) : m)))} className={`${inputCls} mt-1`} aria-label={`${s.id} minutes`} /></label>)}</div>
            <AmbientControls compact /><Button variant="primary" onClick={begin}>Begin ({mins.reduce((a, b) => a + b)} min)</Button></GlassPanel>
        ) : <AmbientControls compact />}</div>
      {stage >= 0 && (
        <GlassPanel className="space-y-4 p-5">
          <ol className="flex gap-1 text-[10px]">{STAGES.map((s, i) => <li key={s.id} className={`flex-1 border-b-2 pb-1 text-center ${i === stage ? "border-gold text-gold" : "border-line/10 text-ivory/40"}`}>{s.id}</li>)}</ol>
          <h3 className="font-serif text-2xl">{STAGES[stage].name}</h3><p className="text-sm text-ivory/70">{STAGES[stage].help}</p>
          <p className="font-mono text-3xl">{fmt(left)}</p>
          {stage < 3 && <textarea value={notes[stage]} onChange={(e) => setNotes(notes.map((n, i) => (i === stage ? e.target.value : n)))} rows={5} placeholder="Reflection notes (optional)" aria-label="Reflection notes" className={inputCls} />}
          <div className="flex gap-2">{!finished && <><Button onClick={() => setRunning(!running)}>{running ? "Pause" : "Resume"}</Button><Button variant="primary" onClick={next}>{stage >= 3 ? "Finish" : "Next stage"}</Button></>}
            {(finished || stage === 3) && !saved && <Button variant="primary" onClick={save}>Save session</Button>}{saved && <span className="self-center text-xs text-gold">Session saved</span>}
            <Button variant="ghost" onClick={() => { setStage(-1); setRunning(false); ambient.stop(); }}>End</Button></div>
        </GlassPanel>
      )}
    </div>
  );
}

/** Fullscreen, distraction-free: timer, optional scripture, optional ambient audio and breathing guide. No AI, no notifications. */
export function Silent() {
  const [open, setOpen] = useState(false);
  const [mins, setMins] = useState(10); const [ref, setRef] = useState(""); const [showRef, setShowRef] = useState(false); const [breath, setBreath] = useState(false);
  const [left, setLeft] = useState(0); const [phase, setPhase] = useState(0); const started = useRef(0);
  const end = async () => {
    const m = Math.round((Date.now() - started.current) / 60000);
    ambient.stop(); setOpen(false);
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    if (m >= 1) await call("session.save", { kind: "silent", minutes: m }).catch(() => {});
  };
  useEffect(() => { if (!open) return; const t = setInterval(() => setLeft((l) => l - 1), 1000); return () => clearInterval(t); }, [open]);
  useEffect(() => { if (open && left <= 0) void end(); }, [left, open]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!open || !breath) return; const t = setTimeout(() => setPhase((p) => (p + 1) % 2), 5000); return () => clearTimeout(t); }, [open, breath, phase]);
  useEffect(() => { if (!open) return; const k = (e: KeyboardEvent) => e.key === "Escape" && void end(); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }); // eslint-disable-line react-hooks/exhaustive-deps
  const start = () => { started.current = Date.now(); setLeft(mins * 60); setPhase(0); setOpen(true); void document.documentElement.requestFullscreen?.().catch(() => {}); };
  return (
    <>
      <GlassPanel className="max-w-xl space-y-4 p-6">
        <p className="text-sm text-ivory/70">A completely minimal space: no notifications, no AI, no distractions. Press Esc to leave at any time.</p>
        <label className="block text-xs text-ivory/60">Duration: {mins} minutes<input type="range" min={1} max={60} value={mins} onChange={(e) => setMins(Number(e.target.value))} className="mt-1 w-full" /></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={showRef} onChange={(e) => setShowRef(e.target.checked)} className="accent-[rgb(var(--gold))]" />Show a Scripture passage</label>
        {showRef && <input value={ref} onChange={(e) => setRef(e.target.value)} placeholder="e.g. Psalm 46:10" aria-label="Passage" className={inputCls} />}
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={breath} onChange={(e) => setBreath(e.target.checked)} className="accent-[rgb(var(--gold))]" />Breathing guide</label>
        <AmbientControls compact /><Button variant="primary" onClick={start}>Begin silent prayer</Button>
      </GlassPanel>
      {open && (
        <div className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-obsidian text-ivory">
          <button onClick={() => void end()} aria-label="End session" className="absolute right-6 top-6 text-ivory/30 hover:text-ivory"><X className="h-5 w-5" /></button>
          {showRef && ref && <div className="mb-12 max-w-xl px-6"><Passage refStr={ref} className="border-0 bg-transparent text-center" /></div>}
          {breath && <div className="mb-10 h-24 w-24 rounded-full border border-gold/30" style={{ transform: `scale(${phase === 0 ? 1.5 : 0.8})`, transition: "transform 5s ease-in-out" }} aria-hidden />}
          <p className="font-mono text-5xl text-ivory/70" role="timer">{fmt(Math.max(0, left))}</p>
        </div>
      )}
    </>
  );
}

export function History() {
  const [rows, setRows] = useState<{ id: number; kind: string; minutes: number; passageRef: string | null; notes: string; at: string }[]>([]);
  useEffect(() => { call<typeof rows>("session.list", {}).then(setRows).catch(() => {}); }, []);
  if (!rows.length) return <p className="text-sm text-ivory/50">Completed sessions will appear here.</p>;
  return <ul className="max-w-2xl space-y-2">{rows.map((r) => <li key={r.id} className="rounded-lg border border-line/10 p-3 text-sm"><span className="meta">{r.at.slice(0, 16)} · {r.kind} · {r.minutes} min{r.passageRef ? ` · ${r.passageRef}` : ""}</span>{r.notes && <p className="mt-1 whitespace-pre-wrap text-ivory/70">{r.notes}</p>}</li>)}</ul>;
}
