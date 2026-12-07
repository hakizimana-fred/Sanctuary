"use client";
import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Passage } from "@/components/scripture/Passage";
import { Button, GlassPanel, PageHeader } from "@/components/ui";
import { AmbientControls } from "@/components/ui/AmbientControls";
import { Scene, type EnvId } from "@/features/heaven/Scene";
import { ambient } from "@/lib/audio";
import { call } from "@/lib/rpc";
import { useSettings } from "@/stores/settings";

const ENVS: { id: EnvId; name: string; blurb: string; purpose: string; preset: string; refs: string[] }[] = [
  { id: "garden", name: "The Garden", blurb: "Inspired by biblical garden imagery.", purpose: "Reflection · gratitude · contemplation", preset: "Garden", refs: ["Genesis 2:8-9", "Psalm 23:2", "Psalm 1:3", "Song of Solomon 2:11-12"] },
  { id: "upper-room", name: "The Upper Room", blurb: "Inspired by the account of the upper room.", purpose: "Prayer · Scripture meditation", preset: "Upper Room", refs: ["Acts 1:12-14", "John 14:27", "Luke 22:19-20"] },
  { id: "wilderness", name: "The Wilderness", blurb: "Inspired by biblical wilderness narratives.", purpose: "Discipline · reflection · overcoming temptation", preset: "Wilderness", refs: ["Matthew 4:1-4", "Deuteronomy 8:2-3", "Hosea 2:14", "1 Corinthians 10:13"] },
  { id: "mountain", name: "The Mountain", blurb: "Inspired by biblical mountain imagery.", purpose: "Quiet contemplation · theological reflection", preset: "Mountain", refs: ["Psalm 121:1-2", "Isaiah 40:31", "Psalm 46:10", "Matthew 5:1-3"] },
  { id: "city", name: "The Heavenly City", blurb: "Inspired by biblical eschatological imagery.", purpose: "Hope · resurrection · new creation · eternal life", preset: "Heavenly City", refs: ["Revelation 21:1-4", "Revelation 21:23", "Isaiah 65:17", "1 Corinthians 15:51-52"] },
];
const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

export default function HeavenRoom() {
  const reduce = useSettings((s) => s.settings.reduceMotion);
  const [sel, setSel] = useState<(typeof ENVS)[number] | null>(null);
  const [open, setOpen] = useState(false);
  const [mins, setMins] = useState(10); const [left, setLeft] = useState(0); const [intensity, setIntensity] = useState(0.5);
  const [verses, setVerses] = useState(true); const [sound, setSound] = useState(false); const [ui, setUi] = useState(true); const [vi, setVi] = useState(0);
  const started = useRef(0); const idle = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const wake = () => { setUi(true); clearTimeout(idle.current); idle.current = setTimeout(() => setUi(false), 3500); };
  const end = async () => {
    const m = Math.round((Date.now() - started.current) / 60000);
    ambient.stop(); setOpen(false); setSound(false);
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    if (m >= 1 && sel) await call("session.save", { kind: "heaven-room", minutes: m, passageRef: sel.refs[vi] }).catch(() => {});
  };
  const enter = (e: (typeof ENVS)[number]) => { setSel(e); setLeft(mins * 60); setVi(0); started.current = Date.now(); setOpen(true); wake(); void document.documentElement.requestFullscreen?.().catch(() => {}); };
  useEffect(() => { if (!open) return; const t = setInterval(() => setLeft((l) => l - 1), 1000); return () => clearInterval(t); }, [open]);
  useEffect(() => { if (open && left <= 0) void end(); }, [left, open]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!open || !sel) return; const t = setInterval(() => setVi((v) => (v + 1) % sel.refs.length), 45000); return () => clearInterval(t); }, [open, sel]);
  useEffect(() => { if (!open) return; const k = (e: KeyboardEvent) => { if (e.key === "Escape") void end(); else wake(); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => ambient.stop(0.2), []);

  return (
    <>
      <PageHeader title="Heaven Room" meta="Symbolic · contemplative" subtitle="Peaceful environments inspired by biblical imagery. They are symbols for reflection — not simulations of heaven and not a way to induce supernatural experiences." />
      <div className="mb-5 flex items-center gap-4 text-sm"><label>Session length: <strong>{mins} min</strong><input type="range" min={1} max={60} value={mins} onChange={(e) => setMins(Number(e.target.value))} className="ml-3 align-middle" aria-label="Session length" /></label></div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {ENVS.map((e) => (
          <GlassPanel key={e.id} className="overflow-hidden"><div className="relative h-36"><Scene env={e.id} intensity={0.4} still /></div>
            <div className="p-4"><h3 className="font-serif text-xl">{e.name}</h3><p className="text-xs text-ivory/55">{e.blurb}</p><p className="meta mt-2">{e.purpose}</p><Button className="mt-3" variant="primary" onClick={() => enter(e)}>Enter</Button></div></GlassPanel>
        ))}
      </div>
      {open && sel && (
        <div className="fixed inset-0 z-[60] bg-black" onMouseMove={wake} style={{ cursor: ui ? "default" : "none" }}>
          <Scene env={sel.id} intensity={intensity} still={reduce} />
          {verses && <div className="absolute inset-x-0 bottom-24 mx-auto max-w-2xl px-6 text-center transition-opacity duration-1000" key={vi}><Passage refStr={sel.refs[vi]} className="border-0 bg-black/30 backdrop-blur-sm" /></div>}
          <div className={`absolute inset-x-0 top-0 flex items-center justify-between bg-gradient-to-b from-black/60 to-transparent p-4 transition-opacity duration-700 ${ui ? "opacity-100" : "pointer-events-none opacity-0"}`}>
            <span className="font-serif text-lg text-ivory/90">{sel.name} <span className="ml-3 font-mono text-sm text-ivory/60">{fmt(Math.max(0, left))}</span></span>
            <button onClick={() => void end()} aria-label="Leave" className="rounded p-1 text-ivory/70 hover:text-ivory"><X className="h-5 w-5" /></button>
          </div>
          <div className={`absolute inset-x-0 bottom-0 flex flex-wrap items-center gap-6 bg-gradient-to-t from-black/70 to-transparent p-4 text-xs text-ivory/80 transition-opacity duration-700 ${ui ? "opacity-100" : "pointer-events-none opacity-0"}`}>
            <label>Intensity <input type="range" min={0} max={1} step={0.05} value={intensity} onChange={(e) => setIntensity(Number(e.target.value))} aria-label="Intensity" className="ml-2 align-middle" /></label>
            <label className="flex items-center gap-1"><input type="checkbox" checked={verses} onChange={(e) => setVerses(e.target.checked)} />Scripture</label>
            <label className="flex items-center gap-1"><input type="checkbox" checked={sound} onChange={(e) => { setSound(e.target.checked); if (e.target.checked) { ambient.start(); ambient.applyPreset(sel.preset); } else ambient.stop(); }} />Ambient sound</label>
            {sound && <AmbientControls compact />}
          </div>
        </div>
      )}
    </>
  );
}
