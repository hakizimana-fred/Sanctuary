"use client";
import { Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { Button, ErrorNote, GlassPanel, inputCls, Spinner } from "@/components/ui";
import { DELIVERY_STYLES, SPEECH_WPM, TOPICS, estimateSeconds } from "@shared/pulpit";
import { call, useEvent } from "@/lib/rpc";
import { fmtMin, type Voice } from "@/lib/pulpit";
import { SermonView } from "./SermonView";

export interface Status { ai: { backend: string | null; reachable: boolean; model: string; modelCount: number }; tts: { engine: string | null; ffmpeg: boolean; help: string | null; voices: Voice[] }; bibleVerses: number }
const Field = ({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) => <label className="block text-sm text-ivory/70"><span className="meta mb-1 block">{label}</span>{children}{hint && <span className="mt-1 block text-xs text-ivory/40">{hint}</span>}</label>;

export function Pastor({ status, onEnter }: { status: Status | null; onEnter: (id: number) => void }) {
  const [f, setF] = useState({ title: "", subject: "", message: "", scripture: "both", extraRefs: "", minutes: 30, voice: "michael", speed: 1, delivery: "warm", hymns: true, closingPrayer: true, topicId: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [jobId, setJobId] = useState<number | null>(null);
  const [pct, setPct] = useState<{ pct: number; message: string } | null>(null);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));

  useEffect(() => { void call<Record<string, unknown>>("pulpit.pref.get").then((p) => setF((x) => ({ ...x, ...(p.voice ? { voice: String(p.voice) } : {}), ...(p.speed ? { speed: Number(p.speed) } : {}), ...(p.delivery ? { delivery: String(p.delivery) } : {}), ...(p.minutes ? { minutes: Number(p.minutes) } : {}) }))).catch(() => {}); }, []);
  useEvent("pulpit:progress", (d) => { if (d.sermonId === jobId) { setPct({ pct: d.pct, message: d.message }); if (d.stage === "failed" || d.stage === "done") setBusy(false); } });

  const words = Math.round(f.minutes * SPEECH_WPM * f.speed);
  const generate = async (cfg = f) => {
    setErr(null); setBusy(true); setPct({ pct: 1, message: "Starting…" });
    try {
      for (const [k, v] of [["voice", cfg.voice], ["speed", cfg.speed], ["delivery", cfg.delivery], ["minutes", cfg.minutes]] as const) void call("pulpit.pref.set", { key: k, value: v }).catch(() => {});
      const id = await call<number>("pulpit.generate", { ...cfg, title: cfg.title || undefined, message: cfg.message || undefined, extraRefs: cfg.extraRefs || undefined, topicId: cfg.topicId || undefined, scripture: cfg.scripture });
      setJobId(id);
    } catch (e) { setErr(e instanceof Error ? e.message : String(e)); setBusy(false); }
  };
  const todays = async () => {
    setErr(null); setBusy(true); setPct({ pct: 1, message: "Choosing today’s message…" });
    try {
      const t = await call<{ topicId: string; title: string; subject: string; message: string }>("pulpit.todays");
      const cfg = { ...f, title: t.title, subject: t.subject, message: t.message, topicId: t.topicId };
      setF(cfg); await generate(cfg);
    } catch (e) { setErr(e instanceof Error ? e.message : String(e)); setBusy(false); }
  };
  const pick = (id: string) => { const t = TOPICS.find((x) => x.id === id); if (t) setF((x) => ({ ...x, topicId: t.id, title: t.title, subject: t.subject, message: t.message })); };
  const blocked = status && (!status.ai.modelCount || status.bibleVerses < 1000);

  if (jobId && !busy && pct?.pct === 100) return <SermonView id={jobId} onEnter={onEnter} onClose={() => { setJobId(null); setPct(null); }} onDeleted={() => { setJobId(null); setPct(null); }} />;
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
      <GlassPanel className="space-y-4 p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-2xl text-ivory">Prepare a sermon</h2>
          <Button variant="primary" onClick={() => void todays()} disabled={busy || !!blocked}><Sparkles className="mr-1.5 inline h-4 w-4" />Today’s Message</Button>
        </div>
        <p className="-mt-2 text-xs text-ivory/50">“Today’s Message” lets the AI choose a subject from the topic library, favouring themes you have not heard lately, and prepares the whole sermon.</p>
        <Field label="Topic library"><select className={inputCls} value={f.topicId} onChange={(e) => pick(e.target.value)}><option value="">Custom subject…</option>{TOPICS.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}</select></Field>
        <Field label="Sermon title (optional)"><input className={inputCls} value={f.title} onChange={(e) => set("title", e.target.value)} placeholder="Breaking Free From Addiction" /></Field>
        <Field label="Main subject"><textarea className={`${inputCls} h-20`} value={f.subject} onChange={(e) => set("subject", e.target.value)} placeholder="Overcoming destructive habits through faith, discipline, repentance, and grace." /></Field>
        <Field label="Central message (optional)"><input className={inputCls} value={f.message} onChange={(e) => set("message", e.target.value)} placeholder="Freedom is a journey walked in grace and honest community." /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Scripture"><select className={inputCls} value={f.scripture} onChange={(e) => set("scripture", e.target.value)}><option value="both">Old and New Testament</option><option value="nt">New Testament</option><option value="ot">Old Testament</option><option value="gospels">Gospels</option><option value="psalms">Psalms</option></select></Field>
          <Field label="Preferred passages (optional)" hint="Separate with semicolons"><input className={inputCls} value={f.extraRefs} onChange={(e) => set("extraRefs", e.target.value)} placeholder="Romans 7:15-25; Galatians 5:1" /></Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label={`Duration: ${f.minutes} min`} hint={`≈ ${words.toLocaleString()} spoken words`}><input type="range" min={5} max={90} step={5} value={f.minutes} onChange={(e) => set("minutes", Number(e.target.value))} className="w-full" /></Field>
          <Field label="Voice"><select className={inputCls} value={f.voice} onChange={(e) => set("voice", e.target.value)}>{(status?.tts.voices ?? []).map((v) => <option key={v.id} value={v.id}>{v.name}{v.installed ? "" : " — not installed"}</option>)}</select></Field>
          <Field label={`Speed: ${f.speed.toFixed(2)}×`}><input type="range" min={0.8} max={1.25} step={0.05} value={f.speed} onChange={(e) => set("speed", Number(e.target.value))} className="w-full" /></Field>
        </div>
        <Field label="Delivery style"><select className={inputCls} value={f.delivery} onChange={(e) => set("delivery", e.target.value)}>{DELIVERY_STYLES.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}</select></Field>
        <div className="flex flex-wrap gap-5 text-sm text-ivory/75">
          <label className="flex items-center gap-2"><input type="checkbox" checked={f.hymns} onChange={(e) => set("hymns", e.target.checked)} />Include hymns (chosen automatically, replaceable)</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={f.closingPrayer} onChange={(e) => set("closingPrayer", e.target.checked)} />Closing prayer and reflection</label>
        </div>
        <ErrorNote error={err ?? (!busy && jobId && pct?.pct === 0 ? `Generation stopped: ${pct.message}` : null)} />
        {busy ? (
          <div className="space-y-2">
            <div className="h-1.5 overflow-hidden rounded bg-ivory/10"><div className="h-full bg-gold/80 transition-all" style={{ width: `${pct?.pct ?? 0}%` }} /></div>
            <p className="flex items-center gap-2 text-sm text-gold"><Spinner />{pct?.message}</p>
            {jobId && <Button variant="ghost" onClick={() => void call("pulpit.cancel", { id: jobId })}>Cancel</Button>}
            <p className="text-xs text-ivory/45">A local model writes every section, so a long sermon can take a while. You can leave this page; the sermon will appear in your library when it is ready.</p>
          </div>
        ) : <Button variant="primary" disabled={f.subject.trim().length < 3 || !!blocked} onClick={() => void generate()}>Generate sermon</Button>}
        {blocked && <p className="text-sm text-bronze">{!status.ai.modelCount ? "No local model was detected: open the AI Engine screen." : "No complete Bible translation is installed."}</p>}
      </GlassPanel>
      <aside className="space-y-3">
        <GlassPanel className="p-4 text-sm text-ivory/70">
          <p className="meta mb-2">What will be prepared</p>
          <ul className="list-disc space-y-1 pl-4"><li>Research: verified passages from your local Bible and excerpts from your Theological Library</li><li>An outline, then each section written separately to its time budget</li><li>Scripture readings copied verbatim; every other reference checked and unverifiable ones removed</li><li>Natural American-English voice, cached per section</li></ul>
          <p className="mt-3 text-xs text-ivory/45">Estimated length ≈ {fmtMin(estimateSeconds(words, f.speed))} at this speed, plus hymn recordings.</p>
        </GlassPanel>
        <GlassPanel className="p-4 text-xs leading-relaxed text-ivory/55"><p className="meta mb-2">About the AI Pastor</p>This is a teaching and devotional assistant. It is not an ordained pastor, does not speak for God, makes no prophecies or promises of healing, and acknowledges where Christians disagree. It supports, and never replaces, a real church and pastoral relationships.</GlassPanel>
      </aside>
    </div>
  );
}
