"use client";
import { Check, Circle, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Button, GlassPanel } from "@/components/ui";
import { call, useEvent } from "@/lib/rpc";
import { fmtTime } from "@/lib/pulpit";

export interface Job { sermonId: number; kind: string; title: string; stage: string; message: string; pct: number; startedAt: number; sections: { label: string; done: boolean }[]; words: number; targetWords: number; writeStartedAt?: number }

/** Live view of a sermon being written. The job runs in the main process, so this can be left and re-opened at any time. */
export function GenerationPanel({ id, onEnter, canListen }: { id: number; onEnter?: () => void; canListen?: boolean }) {
  const [job, setJob] = useState<Job | null>(null);
  const [live, setLive] = useState("");
  const [now, setNow] = useState(Date.now());
  useEffect(() => { void call<Job[]>("pulpit.jobs").then((j) => setJob(j.find((x) => x.sermonId === id) ?? null)).catch(() => {}); const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, [id]);
  useEvent("pulpit:progress", (d) => { if (d.sermonId === id && d.state) setJob(d.state); });
  useEvent("pulpit:live", (d) => { if (d.sermonId === id) setLive(d.text); });
  if (!job) return <GlassPanel className="p-4 text-sm text-ivory/60">Writing… (reconnecting to the running job)</GlassPanel>;

  const elapsed = (now - job.startedAt) / 1000;
  // Time left = words still to write / speed measured only while writing (the outline and research steps must not count).
  const wSec = job.writeStartedAt ? (now - job.writeStartedAt) / 1000 : 0;
  const eta = job.stage === "writing" && job.words >= 120 && wSec > 15 && job.targetWords > job.words ? Math.min(6 * 3600, ((job.targetWords - job.words) * wSec) / job.words) : job.stage === "writing" && job.targetWords <= job.words ? 0 : null;
  const doneN = job.sections.filter((s) => s.done).length;
  const stages = [["topic", "Subject"], ["research", "Research"], ["outline", "Outline"], ["hymns", "Hymns"], ["writing", "Writing"]] as const;
  const order = stages.findIndex((s) => s[0] === job.stage);

  return (
    <GlassPanel className="space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div><p className="meta">Preparing on this computer</p><h3 className="font-serif text-2xl text-ivory">{job.title}</h3></div>
        <div className="text-right font-mono text-xs text-ivory/60"><p>Elapsed {fmtTime(elapsed)}</p><p>{eta !== null ? `About ${fmtTime(eta)} left` : job.stage === "writing" ? "Estimating after the first sections…" : "Early steps; estimate comes once writing starts"}</p></div>
      </div>
      <div className="h-2 overflow-hidden rounded bg-ivory/10"><div className="h-full bg-gold/80 transition-all duration-700" style={{ width: `${job.pct}%` }} /></div>
      <ol className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
        {stages.map(([k, label], i) => (
          <li key={k} className={`flex items-center gap-1 ${i < order || job.stage === "done" ? "text-forest" : i === order ? "text-gold" : "text-ivory/35"}`}>
            {i < order ? <Check className="h-3 w-3" /> : i === order ? <Loader2 className="h-3 w-3 animate-spin" /> : <Circle className="h-3 w-3" />}{label}
          </li>
        ))}
      </ol>
      <p className="text-sm text-gold">{job.message}</p>
      {!!job.sections.length && (
        <div>
          <p className="meta mb-1.5">Sections · {doneN}/{job.sections.length} written · {job.words.toLocaleString()} words</p>
          <ul className="grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
            {job.sections.map((s, i) => (
              <li key={i} className={`flex items-center gap-1.5 text-xs ${s.done ? "text-ivory/80" : i === doneN ? "text-gold" : "text-ivory/35"}`}>
                {s.done ? <Check className="h-3 w-3 text-forest" /> : i === doneN ? <Loader2 className="h-3 w-3 animate-spin" /> : <Circle className="h-3 w-3" />}{s.label}
              </li>
            ))}
          </ul>
        </div>
      )}
      {live && job.stage === "writing" && <blockquote className="max-h-28 overflow-hidden border-l-2 border-gold/30 pl-3 font-serif text-sm italic leading-relaxed text-ivory/60 [mask-image:linear-gradient(to_bottom,transparent,black_35%)]">{live}</blockquote>}
      <div className="flex flex-wrap items-center gap-2">
        {canListen && onEnter && <Button variant="primary" onClick={onEnter}>Start listening now</Button>}
        <Button onClick={() => void call("pulpit.cancel", { id })}>Pause (keeps what is written)</Button>
        <span className="text-xs text-ivory/45">{canListen ? "Each section is voiced as soon as it is written; you can listen while the rest is prepared." : "Each finished section is voiced automatically so you can start listening early."} Tired of waiting? Pause now and resume later from the same section. You can also leave this page: writing continues in the background.</span>
      </div>
    </GlassPanel>
  );
}
