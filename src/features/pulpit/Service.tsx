"use client";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Button, ErrorNote, GlassPanel, inputCls, Spinner } from "@/components/ui";
import { SECTION_LABELS, TOPICS, type SectionKind, type SectionSpec } from "@shared/pulpit";
import { call, useEvent } from "@/lib/rpc";
import type { Hymn } from "@/lib/pulpit";
import { SermonView } from "./SermonView";
import type { Status } from "./Pastor";

const KINDS: SectionKind[] = ["welcome", "prayer", "hymn", "scripture", "teaching", "reflection", "closing_prayer", "benediction"];

export function Service({ status, onEnter }: { status: Status | null; onEnter: (id: number) => void }) {
  const [minutes, setMinutes] = useState(60);
  const [subject, setSubject] = useState(""); const [title, setTitle] = useState(""); const [topicId, setTopicId] = useState("");
  const [voice, setVoice] = useState("michael");
  const [plan, setPlan] = useState<SectionSpec[]>([]);
  const [hymns, setHymns] = useState<Hymn[]>([]);
  const [jobId, setJobId] = useState<number | null>(null);
  const [state, setState] = useState<{ pct: number; message: string; stage: string } | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => { void call<SectionSpec[]>("pulpit.servicePlan", { minutes }).then(setPlan); }, [minutes]);
  useEffect(() => { void call<Hymn[]>("hymn.list", {}).then(setHymns).catch(() => {}); }, []);
  useEvent("pulpit:progress", (d) => { if (d.sermonId === jobId) setState({ pct: d.pct, message: d.message, stage: d.stage }); });

  const total = plan.reduce((a, s) => a + s.minutes, 0);
  const move = (i: number, d: number) => setPlan((p) => { const n = [...p]; const j = i + d; if (j < 0 || j >= n.length) return p; [n[i], n[j]] = [n[j], n[i]]; return n; });
  const start = async () => {
    setErr(null);
    try {
      const t = TOPICS.find((x) => x.id === topicId);
      const id = await call<number>("pulpit.generate", { kind: "service", title: title || t?.title, subject: subject || t?.subject || "A reflection on God's grace", message: t?.message, minutes, voice, speed: 1, delivery: "warm", hymns: true, closingPrayer: true, topicId: topicId || undefined, plan });
      setJobId(id); setState({ pct: 1, message: "Starting…", stage: "research" });
    } catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
  };
  if (jobId && state?.stage === "done") return <SermonView id={jobId} onEnter={onEnter} onClose={() => { setJobId(null); setState(null); }} />;
  const running = jobId && state && state.stage !== "failed";
  return (
    <div className="space-y-4">
      <p className="rounded-md border border-bronze/40 bg-charcoal/60 px-3 py-2 text-sm text-parchment">Sunday Service is an <strong>AI-generated devotional service</strong>, prepared and read aloud on your computer. It is not a congregational gathering and not led by an ordained pastor; it is meant to complement, never replace, gathering with a real church.</p>
      <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
        <GlassPanel className="space-y-4 p-5">
          <h2 className="font-serif text-2xl text-ivory">Service settings</h2>
          <label className="block"><span className="meta mb-1 block">Sermon subject</span>
            <select className={inputCls} value={topicId} onChange={(e) => { setTopicId(e.target.value); const t = TOPICS.find((x) => x.id === e.target.value); if (t) { setSubject(t.subject); setTitle(t.title); } }}><option value="">Custom…</option>{TOPICS.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}</select></label>
          <input className={inputCls} value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject (leave empty for a message on grace)" />
          <label className="block"><span className="meta mb-1 block">Service length: {minutes} min</span><input type="range" min={20} max={90} step={5} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} className="w-full" /></label>
          <label className="block"><span className="meta mb-1 block">Pastor voice</span><select className={inputCls} value={voice} onChange={(e) => setVoice(e.target.value)}>{(status?.tts.voices ?? []).map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</select></label>
          <ErrorNote error={err} />
          {running ? <div className="space-y-2"><div className="h-1.5 overflow-hidden rounded bg-ivory/10"><div className="h-full bg-gold/80" style={{ width: `${state.pct}%` }} /></div><p className="flex items-center gap-2 text-sm text-gold"><Spinner />{state.message}</p></div>
            : <Button variant="primary" disabled={!plan.length} onClick={() => void start()}>Prepare the service</Button>}
          {state?.stage === "failed" && <p className="text-sm text-red-300">{state.message}</p>}
        </GlassPanel>
        <GlassPanel className="p-5">
          <div className="mb-3 flex items-baseline justify-between"><h2 className="font-serif text-2xl text-ivory">Order of service</h2><span className="text-xs text-ivory/50">{Math.round(total)} min planned</span></div>
          <ol className="space-y-1.5">
            {plan.map((s, i) => (
              <li key={i} className="flex items-center gap-2 rounded-md border border-line/10 px-2 py-1.5 text-sm">
                <span className="w-5 text-center font-mono text-xs text-ivory/40">{i + 1}</span>
                <select className="min-w-0 flex-1 bg-transparent text-ivory" value={s.kind} onChange={(e) => setPlan((p) => p.map((x, j) => (j === i ? { ...x, kind: e.target.value as SectionKind, heading: undefined } : x)))}>{KINDS.map((k) => <option key={k} value={k} className="bg-charcoal">{SECTION_LABELS[k]}</option>)}</select>
                {s.kind === "hymn" && <select className="w-36 bg-transparent text-xs text-ivory/70" value={s.hymnId ?? ""} onChange={(e) => setPlan((p) => p.map((x, j) => (j === i ? { ...x, hymnId: e.target.value ? Number(e.target.value) : undefined } : x)))}><option value="" className="bg-charcoal">Auto-select</option>{hymns.map((h) => <option key={h.id} value={h.id} className="bg-charcoal">{h.title}</option>)}</select>}
                <input type="number" min={1} max={60} value={Math.round(s.minutes)} onChange={(e) => setPlan((p) => p.map((x, j) => (j === i ? { ...x, minutes: Number(e.target.value) } : x)))} className="w-12 rounded border border-line/20 bg-charcoal/70 px-1 py-0.5 text-right text-xs" aria-label="Minutes" />
                <button aria-label="Move up" onClick={() => move(i, -1)} className="text-ivory/50 hover:text-gold"><ArrowUp className="h-3.5 w-3.5" /></button>
                <button aria-label="Move down" onClick={() => move(i, 1)} className="text-ivory/50 hover:text-gold"><ArrowDown className="h-3.5 w-3.5" /></button>
                <button aria-label="Remove" onClick={() => setPlan((p) => p.filter((_, j) => j !== i))} className="text-ivory/50 hover:text-red-300"><Trash2 className="h-3.5 w-3.5" /></button>
              </li>
            ))}
          </ol>
          <div className="mt-3 flex gap-2"><Button variant="ghost" onClick={() => setPlan((p) => [...p, { kind: "reflection", minutes: 3 }])}><Plus className="mr-1 inline h-3.5 w-3.5" />Add segment</Button><Button variant="ghost" onClick={() => void call<SectionSpec[]>("pulpit.servicePlan", { minutes }).then(setPlan)}>Reset</Button></div>
        </GlassPanel>
      </div>
    </div>
  );
}
