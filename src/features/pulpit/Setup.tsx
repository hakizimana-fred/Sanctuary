"use client";
import { CheckCircle2, CircleAlert } from "lucide-react";
import { useEffect, useState } from "react";
import { Button, GlassPanel, Spinner } from "@/components/ui";
import { call } from "@/lib/rpc";
import type { Status } from "./Pastor";

const Row = ({ ok, label, detail }: { ok: boolean; label: string; detail: string }) => (
  <li className="flex items-start gap-2 text-sm">{ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-forest" /> : <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-bronze" />}<span><span className="text-ivory">{label}</span> <span className="text-ivory/55">{detail}</span></span></li>
);

export function Setup({ status, reload }: { status: Status | null; reload: () => void }) {
  const [playing, setPlaying] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [cache, setCache] = useState<{ files: number; bytes: number } | null>(null);
  useEffect(() => { void call<{ files: number; bytes: number }>("pulpit.audio.cacheSize").then(setCache).catch(() => {}); }, []);
  if (!status) return <Spinner />;
  const sample = async (voice: string) => {
    setErr(null); setPlaying(voice);
    try { const url = await call<string>("pulpit.voiceSample", { voice, speed: 1 }); const a = new Audio(url); a.onended = () => setPlaying(null); await a.play(); }
    catch (e) { setErr(e instanceof Error ? e.message : String(e)); setPlaying(null); }
  };
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <GlassPanel className="space-y-3 p-5">
        <h2 className="font-serif text-2xl text-ivory">Offline readiness</h2>
        <ul className="space-y-2">
          <Row ok={status.ai.reachable || status.ai.modelCount > 0} label="Local Qwen model" detail={status.ai.model ? `${status.ai.model} via ${status.ai.backend}${status.ai.reachable ? "" : " (starts automatically when a sermon is written)"}` : "No model detected: open the AI Engine screen."} />
          <Row ok={status.bibleVerses > 1000} label="Local Bible" detail={`${status.bibleVerses.toLocaleString()} verses installed for retrieval and validation`} />
          <Row ok={!!status.tts.engine} label="Voice engine (Piper neural TTS)" detail={status.tts.engine ? "installed, runs on this computer's CPU" : "not installed"} />
          <Row ok={status.tts.ffmpeg} label="FFmpeg" detail={status.tts.ffmpeg ? "found: speech is stored as compact MP3" : "not found: speech is stored as WAV (larger files)"} />
        </ul>
        {status.tts.help && <p className="rounded-md border border-bronze/40 bg-charcoal/60 p-3 text-sm text-parchment">{status.tts.help}<br /><span className="text-xs text-ivory/55">Internet is needed only for that one-time download of the engine and voice models; sermons, speech and hymns then work fully offline.</span></p>}
        {cache && <p className="text-xs text-ivory/50">Audio cache: {cache.files} files, {(cache.bytes / 1048576).toFixed(1)} MB</p>}
        <Button onClick={reload}>Re-check</Button>
      </GlassPanel>
      <GlassPanel className="space-y-3 p-5">
        <h2 className="font-serif text-2xl text-ivory">Pastor voices</h2>
        <p className="text-xs text-ivory/50">General American English. These are synthetic voices, not recordings or impersonations of any real person.</p>
        <ul className="space-y-2">{status.tts.voices.map((v) => (
          <li key={v.id} className="flex items-center justify-between gap-2 rounded-md border border-line/10 px-3 py-2">
            <div><p className="font-serif text-lg text-ivory">{v.name}</p><p className="text-xs text-ivory/55">{v.description}</p></div>
            <Button disabled={!v.installed || playing === v.id} onClick={() => void sample(v.id)}>{!v.installed ? "Not installed" : playing === v.id ? "Playing…" : "Hear sample"}</Button>
          </li>))}</ul>
        {err && <p className="text-sm text-red-300">{err}</p>}
      </GlassPanel>
    </div>
  );
}
