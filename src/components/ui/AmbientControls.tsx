"use client";
import { Volume2, VolumeX } from "lucide-react";
import { useState } from "react";
import { ambient, LAYERS, PRESETS, type Layer } from "@/lib/audio";

/** Opt-in ambient mixer. Silent until the user presses a preset or slider. */
export function AmbientControls({ compact = false }: { compact?: boolean }) {
  const [on, setOn] = useState(false);
  const [levels, setLevels] = useState<Record<Layer, number>>({ rain: 0, wind: 0, forest: 0, pad: 0 });
  const [vol, setVol] = useState(0.6);
  const preset = (n: string) => { ambient.start(); ambient.applyPreset(n); const p = PRESETS[n]; setLevels({ rain: p.rain ?? 0, wind: p.wind ?? 0, forest: p.forest ?? 0, pad: p.pad ?? 0 }); setOn(true); };
  const off = () => { ambient.stop(); setOn(false); setLevels({ rain: 0, wind: 0, forest: 0, pad: 0 }); };
  return (
    <div className="space-y-2 text-xs">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="meta mr-1">{on ? <Volume2 className="inline h-3 w-3" /> : <VolumeX className="inline h-3 w-3" />} Ambient</span>
        {Object.keys(PRESETS).map((n) => <button key={n} onClick={() => preset(n)} className="rounded border border-line/15 px-2 py-0.5 hover:bg-charcoal">{n}</button>)}
        {on && <button onClick={off} className="rounded border border-line/15 px-2 py-0.5 text-gold">Off</button>}
      </div>
      {!compact && on && (
        <div className="grid grid-cols-2 gap-x-6 gap-y-1">
          {LAYERS.map((l) => (
            <label key={l.id} className="flex items-center justify-between gap-2">{l.label}
              <input type="range" min={0} max={1} step={0.05} value={levels[l.id]} aria-label={l.label} onChange={(e) => { const v = Number(e.target.value); ambient.setLayer(l.id, v, 0.3); setLevels((s) => ({ ...s, [l.id]: v })); }} />
            </label>
          ))}
          <label className="col-span-2 flex items-center justify-between gap-2">Master volume
            <input type="range" min={0} max={1} step={0.05} value={vol} aria-label="Master volume" onChange={(e) => { const v = Number(e.target.value); setVol(v); ambient.setVolume(v); }} />
          </label>
        </div>
      )}
    </div>
  );
}
