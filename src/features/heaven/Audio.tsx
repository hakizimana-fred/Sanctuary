"use client";
import { Volume2, VolumeX } from "lucide-react";
import { useEffect } from "react";
import { ambient, PRESETS } from "@/lib/audio";
import { useSettings } from "@/stores/settings";

/** Heaven Room sound panel: persisted on/off, volume and soundscape. Audio only ever starts from the Enter click (a user gesture). */
export function useHeavenAudio(active: boolean, envPreset: string | undefined) {
  const { heavenAudioOn, heavenVolume, heavenSoundscape } = useSettings((s) => s.settings);
  const scape = heavenSoundscape && PRESETS[heavenSoundscape] ? heavenSoundscape : envPreset;
  useEffect(() => {
    if (!active || !scape) return;
    if (heavenAudioOn) { ambient.start(); ambient.setVolume(heavenVolume); ambient.applyPreset(scape); }
    else ambient.stop(1);
  }, [active, heavenAudioOn, scape]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (active && heavenAudioOn) ambient.setVolume(heavenVolume); }, [active, heavenAudioOn, heavenVolume]);
}

export function HeavenAudioPanel({ envPreset }: { envPreset: string }) {
  const { heavenAudioOn, heavenVolume, heavenSoundscape } = useSettings((s) => s.settings);
  const set = useSettings((s) => s.set);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button onClick={() => void set("heavenAudioOn", !heavenAudioOn)} aria-pressed={!heavenAudioOn} aria-label={heavenAudioOn ? "Mute ambient sound" : "Unmute ambient sound"} className="rounded border border-line/20 p-1.5 hover:bg-charcoal">
        {heavenAudioOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
      </button>
      <label className="flex items-center gap-2">Volume
        <input type="range" min={0} max={1} step={0.05} value={heavenVolume} aria-label="Ambient volume" onChange={(e) => void set("heavenVolume", Number(e.target.value))} />
      </label>
      <label className="flex items-center gap-2">Soundscape
        <select value={heavenSoundscape} onChange={(e) => void set("heavenSoundscape", e.target.value)} aria-label="Soundscape" className="rounded border border-line/20 bg-black/40 px-1.5 py-0.5">
          <option value="">Suited to this place ({envPreset})</option>
          {Object.keys(PRESETS).map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </label>
    </div>
  );
}
