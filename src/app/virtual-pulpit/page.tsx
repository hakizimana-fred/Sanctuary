"use client";
import { useCallback, useEffect, useState } from "react";
import { PageHeader, Tabs } from "@/components/ui";
import { call, useEvent } from "@/lib/rpc";
import { engine, fmtTime, useEngine } from "@/lib/pulpit";
import { Archive } from "@/features/pulpit/Archive";
import { Church } from "@/features/pulpit/Church";
import { HymnStudio } from "@/features/pulpit/HymnStudio";
import { Pastor, type Status } from "@/features/pulpit/Pastor";
import { Service } from "@/features/pulpit/Service";
import { Setup } from "@/features/pulpit/Setup";
import { Pause, Play } from "lucide-react";

type Tab = "pastor" | "service" | "hymns" | "library" | "setup";
const Chip = ({ ok, children }: { ok: boolean; children: React.ReactNode }) => <span className={`rounded-full border px-2.5 py-0.5 text-[11px] ${ok ? "border-forest/50 text-forest" : "border-bronze/50 text-bronze"}`}>{children}</span>;

export default function VirtualPulpit() {
  const [tab, setTab] = useState<Tab>("pastor");
  const [status, setStatus] = useState<Status | null>(null);
  const [church, setChurch] = useState<number | null>(null);
  const [openId, setOpenId] = useState<number | null>(null);
  const st = useEngine();
  const [writing, setWriting] = useState<Record<string, boolean>>({});
  useEffect(() => { void call<{ kind: string }[]>("pulpit.jobs").then((j) => setWriting(Object.fromEntries(j.map((x) => [x.kind, true])))).catch(() => {}); }, []);
  useEvent("pulpit:progress", (d) => { if (d.state) setWriting((w) => ({ ...w, [d.state.kind]: !["done", "failed", "paused"].includes(d.stage) })); });
  const reload = useCallback(() => { call<Status>("pulpit.status").then(setStatus).catch(() => setStatus(null)); }, []);
  useEffect(() => { reload(); }, [reload]);
  useEffect(() => () => engine.pause(), []);
  const enter = (id: number) => setChurch(id);

  return (
    <>
      <PageHeader title="Virtual Pulpit" meta="Offline · AI-prepared" subtitle="Sermons, services and hymns prepared on this computer by your local Qwen model and read aloud in a natural American-English voice. An AI teaching and devotional aid; not an ordained pastor, and not a substitute for church." />
      <div className="-mt-3 mb-4 flex flex-wrap gap-2">
        <Chip ok={!!status && (status.ai.reachable || status.ai.modelCount > 0)}>Qwen: {status?.ai.model || "not detected"}</Chip>
        <Chip ok={!!status?.tts.engine}>Voice: {status?.tts.engine ? `${status.tts.voices.filter((v) => v.installed).length} voices` : "not installed"}</Chip>
        <Chip ok={(status?.bibleVerses ?? 0) > 1000}>Scripture: {status ? `${status.bibleVerses.toLocaleString()} verses` : "…"}</Chip>
      </div>
      <Tabs tabs={[{ id: "pastor", label: writing.sermon ? "AI Pastor ● writing" : "AI Pastor" }, { id: "service", label: writing.service ? "Sunday Service ● writing" : "Sunday Service" }, { id: "hymns", label: "Hymn Studio" }, { id: "library", label: "Sermon Library" }, { id: "setup", label: "Voices & setup" }]} value={tab} onChange={(t) => { setTab(t); if (t === "library") setOpenId(null); }} />
      {tab === "pastor" && <Pastor status={status} onEnter={enter} />}
      {tab === "service" && <Service status={status} onEnter={enter} />}
      {tab === "hymns" && <HymnStudio />}
      {tab === "library" && <Archive onEnter={enter} openId={openId} setOpenId={setOpenId} />}
      {tab === "setup" && <Setup status={status} reload={reload} />}
      {st.sermon && church === null && (st.playing || st.elapsed > 0) && (
        <div className="fixed bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-3 rounded-full border border-gold/30 bg-obsidian/95 px-4 py-2 shadow-xl">
          <button aria-label={st.playing ? "Pause" : "Play"} onClick={() => engine.toggle()} className="text-gold">{st.playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}</button>
          <button onClick={() => setChurch(st.sermon!.id)} className="max-w-[260px] truncate font-serif text-ivory hover:text-gold">{st.sermon.title}</button>
          <span className="font-mono text-xs text-ivory/50">{fmtTime(st.elapsed)} / {fmtTime(st.total)}</span>
        </div>
      )}
      {church !== null && <Church sermonId={church} onExit={() => { setChurch(null); }} />}
    </>
  );
}
