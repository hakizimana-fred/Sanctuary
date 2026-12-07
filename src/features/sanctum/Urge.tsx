"use client";
import { useEffect, useState } from "react";
import { Passage } from "@/components/scripture/Passage";
import { Button, ErrorNote, GlassPanel, inputCls } from "@/components/ui";
import { call } from "@/lib/rpc";
import { useAsync } from "@/lib/useAsync";
import { useGoals } from "./Recovery";

const FEELINGS = ["Bored", "Lonely", "Stressed", "Angry", "Tired", "Anxious", "Ashamed", "Sad", "Restless"];
const DEFAULT_ACTIONS = ["Leave the room / change location", "Splash cold water on my face", "Go for a walk", "Do 20 push-ups", "Drink water and eat something", "Call or message someone I trust", "Take a shower", "Write for five minutes"];
const PASSAGES = ["1 Corinthians 10:13", "Psalm 46:1", "Romans 8:1", "Psalm 23:1-4", "Psalm 34:18", "Lamentations 3:22-23"];
const STEPS = ["Ground", "Name it", "Pause", "Choose", "Reach out", "Pray", "Record"] as const;
const LAST = STEPS.length - 1;
const PRAYERS = ["Lord, I am struggling and I need your help. Stay with me for the next ten minutes. Amen.", "God, you know me completely and you have not turned away. Give me strength for this moment, and mercy if I fall. Amen.", "Jesus, you were tempted and you understand. Help me to take the next small step. Amen."];

function Breathing() {
  const [phase, setPhase] = useState(0);
  const seq = [["Breathe in", 4], ["Hold", 4], ["Breathe out slowly", 6]] as const;
  useEffect(() => { const t = setTimeout(() => setPhase((p) => (p + 1) % 3), seq[phase][1] * 1000); return () => clearTimeout(t); }, [phase]);
  return <div className="flex flex-col items-center gap-3 py-4"><div className="h-20 w-20 rounded-full border border-gold/50 bg-gold/10 transition-transform ease-in-out" style={{ transform: `scale(${phase === 0 ? 1.4 : phase === 1 ? 1.4 : 0.8})`, transitionDuration: `${seq[phase][1]}s` }} /><p className="font-serif text-xl" aria-live="polite">{seq[phase][0]}</p></div>;
}

export function Urge({ onDone }: { onDone: () => void }) {
  const goals = useGoals();
  const contacts = useAsync(() => call<{ id: number; name: string; detail: string }[]>("contact.list"), []);
  const [step, setStep] = useState(0);
  const [goalId, setGoalId] = useState<number | null>(null);
  const [start, setStart] = useState(6); const [end, setEnd] = useState<number | null>(null);
  const [feelings, setFeelings] = useState<string[]>([]); const [identified, setIdentified] = useState(""); const [trigger, setTrigger] = useState(""); const [prayer, setPrayer] = useState<string | null>(null);
  const [secs, setSecs] = useState(600); const [running, setRunning] = useState(false);
  const [action, setAction] = useState(""); const [contacted, setContacted] = useState(false);
  const [passage, setPassage] = useState<string | null>(null); const [reflection, setReflection] = useState("");
  const [err, setErr] = useState<string | null>(null); const [saved, setSaved] = useState(false);
  useEffect(() => { if (!running || secs <= 0) return; const t = setTimeout(() => setSecs((s) => s - 1), 1000); return () => clearTimeout(t); }, [running, secs]);
  const habits = goals.data?.find((g) => g.id === goalId)?.habits.map((h) => h.text) ?? [];
  const save = async () => {
    try {
      await call("urge.save", { goalId, intensityStart: start, intensityEnd: end, identified: [...feelings, identified].filter(Boolean).join("; "), actionTaken: action, reflection, contacted });
      // Feed the pattern dashboard: a completed session also records its trigger and feelings in the trigger journal.
      if (trigger.trim() || feelings.length) await call("trigger.add", { goalId, situation: identified, emotion: feelings.join(", "), trigger: trigger.trim(), intensity: start, response: action, outcome: `Urge ${start}/10 → ${end ?? start}/10`, reflection });
      setSaved(true);
    } catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
  };
  if (saved) return <GlassPanel className="mx-auto max-w-xl p-8 text-center"><h2 className="font-serif text-2xl">You paused and stayed present.</h2><p className="mt-3 text-sm text-ivory/70">Whatever happened next, this moment of attention matters. You are not defined by your hardest hour. Grace is not withdrawn by struggle.</p><Button className="mt-5" variant="primary" onClick={onDone}>Return</Button></GlassPanel>;
  return (
    <GlassPanel className="mx-auto max-w-2xl p-6">
      <ol className="mb-5 flex gap-2 text-[11px]">{STEPS.map((s, i) => <li key={s} className={`flex-1 border-b-2 pb-1 text-center ${i === step ? "border-gold text-gold" : i < step ? "border-bronze/50 text-ivory/50" : "border-line/10 text-ivory/30"}`}>{s}</li>)}</ol>
      {step === 0 && <div className="text-center"><p className="text-sm text-ivory/70">An urge is a wave: it rises, peaks and passes. Slow your breathing for a minute.</p><Breathing />
        <label className="mt-2 block text-sm">How strong is the urge right now? <strong>{start}/10</strong><input type="range" min={0} max={10} value={start} onChange={(e) => setStart(Number(e.target.value))} className="mt-2 w-full" /></label>
        {goals.data && goals.data.length > 0 && <select value={goalId ?? ""} onChange={(e) => setGoalId(e.target.value ? Number(e.target.value) : null)} aria-label="Related goal" className={`${inputCls} mt-3`}><option value="">Related goal (optional)</option>{goals.data.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select>}</div>}
      {step === 1 && <div><p className="mb-3 text-sm text-ivory/70">What is underneath this urge? Naming it takes away some of its power.</p><div className="flex flex-wrap gap-2">{FEELINGS.map((f) => <button key={f} onClick={() => setFeelings((x) => x.includes(f) ? x.filter((y) => y !== f) : [...x, f])} className={`rounded-full border px-3 py-1 text-sm ${feelings.includes(f) ? "border-gold bg-gold/10 text-gold" : "border-line/20"}`}>{f}</button>)}</div><textarea value={identified} onChange={(e) => setIdentified(e.target.value)} rows={2} placeholder="What is the urge asking for? Anything else I notice (optional)" aria-label="What I notice" className={`${inputCls} mt-3`} /><input value={trigger} onChange={(e) => setTrigger(e.target.value)} placeholder="What set it off? (place, time, person, device, memory — optional)" aria-label="Trigger" className={`${inputCls} mt-3`} /></div>}
      {step === 2 && <div className="text-center"><p className="text-sm text-ivory/70">Before acting, wait. Urges usually peak and fade within 10–20 minutes. Do something small and neutral while the timer runs.</p>
        <p className="my-4 font-mono text-4xl" aria-live="off">{String(Math.floor(secs / 60)).padStart(2, "0")}:{String(secs % 60).padStart(2, "0")}</p>
        <div className="flex justify-center gap-2"><Button variant="primary" onClick={() => setRunning((r) => !r)}>{running ? "Pause timer" : "Start timer"}</Button><Button onClick={() => setPassage(PASSAGES[Math.floor(Math.random() * PASSAGES.length)])}>Show a short passage</Button></div>
        {passage && <div className="mt-4 text-left"><Passage refStr={passage} /></div>}</div>}
      {step === 3 && <div><p className="mb-3 text-sm text-ivory/70">Pick one thing to do instead, right now.</p><div className="grid gap-2 sm:grid-cols-2">{[...habits, ...DEFAULT_ACTIONS].map((a) => <button key={a} onClick={() => setAction(a)} className={`rounded-md border px-3 py-2 text-left text-sm ${action === a ? "border-gold bg-gold/10 text-gold" : "border-line/15 hover:bg-charcoal"}`}>{a}{habits.includes(a) && <span className="meta ml-2">mine</span>}</button>)}</div>
        <input value={DEFAULT_ACTIONS.includes(action) || habits.includes(action) ? "" : action} onChange={(e) => setAction(e.target.value)} placeholder="Or write your own" aria-label="Own action" className={`${inputCls} mt-3`} /></div>}
      {step === 4 && <div><p className="mb-3 text-sm text-ivory/70">If you can, contact someone you trust — you don’t have to carry this alone.</p>
        <ul className="mb-3 space-y-1 text-sm">{contacts.data?.length ? contacts.data.map((c) => <li key={c.id}>{c.name} <span className="text-ivory/50">{c.detail}</span></li>) : <li className="text-ivory/50">No contacts saved yet — add some under “Support”.</li>}</ul>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={contacted} onChange={(e) => setContacted(e.target.checked)} className="accent-[rgb(var(--gold))]" />I reached out to someone</label>
        <p className="mt-4 rounded border border-line/10 p-3 text-xs text-ivory/60">If you feel unsafe or are thinking of harming yourself, contact your local emergency number or crisis line now.</p></div>}
      {step === 5 && <div><p className="mb-3 text-sm text-ivory/70">Optional. Prayer here is simply honest speech to God; you can use words below or your own.</p><div className="space-y-2">{PRAYERS.map((p) => <button key={p} onClick={() => setPrayer(p)} className={`block w-full rounded-md border px-3 py-2 text-left text-sm ${prayer === p ? "border-gold bg-gold/10" : "border-line/10 hover:bg-charcoal/60"}`}>{p}</button>)}</div><p className="mt-3 text-xs text-ivory/50">Prayer is a support, not a replacement for professional help if this struggle is serious.</p></div>}
      {step === 6 && <div className="space-y-3"><label className="block text-sm">How strong is the urge now? <strong>{end ?? start}/10</strong><input type="range" min={0} max={10} value={end ?? start} onChange={(e) => setEnd(Number(e.target.value))} className="mt-2 w-full" /></label>
        <textarea value={reflection} onChange={(e) => setReflection(e.target.value)} rows={4} placeholder="What happened? What helped? What would I try next time? (optional)" aria-label="Reflection" className={inputCls} /><ErrorNote error={err} /></div>}
      <div className="mt-6 flex justify-between"><Button variant="ghost" onClick={() => (step === 0 ? onDone() : setStep(step - 1))}>{step === 0 ? "Cancel" : "Back"}</Button>
        {step < LAST ? <Button variant="primary" onClick={() => setStep(step + 1)}>{step === 5 ? (prayer ? "Next" : "Skip") : "Next"}</Button> : <Button variant="primary" onClick={save}>Save & finish</Button>}</div>
    </GlassPanel>
  );
}
