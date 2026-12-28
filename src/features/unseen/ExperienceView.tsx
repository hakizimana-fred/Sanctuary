"use client";
import { ArrowLeft, Check, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { parseRef } from "@shared/bible";
import { Passage } from "@/components/scripture/Passage";
import { Button } from "@/components/ui";
import { ambient } from "@/lib/audio";
import { call } from "@/lib/rpc";
import { useSettings } from "@/stores/settings";
import { AskPanel } from "./AskPanel";
import { experienceContext } from "./ask";
import { EXPERIENCES } from "./content/experiences";
import { immersiveById } from "./content/immersive";
import { SCENES } from "./scenes";
import { speakAt, stopSpatial } from "./spatial";
import { ClaimBadge } from "./ui";

/**
 * One immersive environment. Loaded on demand (next/dynamic from the page), so none of this code or its scene is
 * fetched until someone enters an experience. It draws on a plain 2D canvas, so it runs on modest hardware.
 */
export default function ExperienceView({ id, go }: { id: string; go: (hash: string) => void }) {
  const x = immersiveById(id), meta = EXPERIENCES.find((e) => e.id === id);
  const reduce = useSettings((s) => s.settings.reduceMotion);
  const [sel, setSel] = useState<string | null>(null);
  const [seen, setSeen] = useState<Set<string>>(new Set());
  const [still, setStill] = useState(reduce);
  const [sound, setSound] = useState(false);
  const [speaking, setSpeaking] = useState<string | null>(null);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef({ still }); live.current.still = still;
  const dirty = useRef(true);

  useEffect(() => { setStill(reduce); }, [reduce]);
  useEffect(() => { dirty.current = true; }, [still]);
  useEffect(() => { void call("unseen.visit", { entryId: `exp-${id}` }).catch(() => {}); return () => { stopSpatial(); ambient.stop(1); }; }, [id]);

  useEffect(() => {
    const el = canvas.current; const draw = SCENES[id]; if (!el || !draw) return;
    const c = el.getContext("2d")!; let raf = 0, t = 0, last = performance.now();
    const resize = () => { const d = Math.min(window.devicePixelRatio || 1, 2); el.width = el.clientWidth * d; el.height = el.clientHeight * d; c.setTransform(d, 0, 0, d, 0, 0); dirty.current = true; };
    resize(); window.addEventListener("resize", resize);
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = (now - last) / 1000; last = now;
      if (live.current.still) { if (!dirty.current) return; } else t += dt;
      dirty.current = false; draw(c, el.clientWidth, el.clientHeight, t);
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, [id]);

  const choose = useCallback((hid: string) => {
    setSel(hid); setVoiceNote(null);
    setSeen((prev) => {
      if (prev.has(hid)) return prev;
      const n = new Set(prev); n.add(hid);
      if (x && n.size === x.hotspots.length) void call("unseen.visit", { entryId: `done-${id}` }).catch(() => {});
      return n;
    });
  }, [x, id]);

  const spot = useMemo(() => x?.hotspots.find((h) => h.id === sel) ?? null, [x, sel]);
  if (!x || !meta) return <p className="text-sm text-ivory/60">Unknown experience.</p>;

  const toggleSound = () => { if (sound) { ambient.stop(1); setSound(false); } else { ambient.start(); ambient.setVolume(0.35); ambient.applyPreset(x.preset); setSound(true); } };
  const hear = async () => {
    if (!spot) return;
    if (speaking === spot.id) { stopSpatial(); setSpeaking(null); return; }
    setSpeaking(spot.id);
    const mode = await speakAt(spot.text?.body ?? spot.desc, spot.x, spot.y, () => setSpeaking((s) => (s === spot.id ? null : s)));
    setVoiceNote(mode === "spatial" ? "The voice is placed where the object sits in the scene. Headphones show it best." : "The offline voice is not installed, so the system voice is used and cannot be positioned.");
  };
  const refOk = spot?.ref && parseRef(spot.ref);

  return (
    <div className="mx-auto max-w-6xl pb-16">
      <button onClick={() => go("experiences")} className="mb-3 inline-flex items-center gap-1 text-sm text-ivory/60 hover:text-gold"><ArrowLeft className="h-4 w-4" />All experiences</button>
      <p className="meta">{meta.source}</p>
      <h1 className="font-serif text-5xl text-ivory">{meta.title}</h1>
      <p className="mt-2 max-w-3xl text-xs italic leading-relaxed text-ivory/55">{x.frame}</p>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <div>
          <div className="relative aspect-video overflow-hidden rounded-xl border border-line/10 bg-midnight">
            <canvas ref={canvas} className="absolute inset-0 h-full w-full" aria-hidden />
            {x.hotspots.map((h) => (
              <button key={h.id} onClick={() => choose(h.id)} aria-label={h.label} aria-pressed={sel === h.id}
                style={{ left: `${h.x}%`, top: `${h.y}%` }} className="group absolute -translate-x-1/2 -translate-y-1/2">
                <span className={`block h-5 w-5 rounded-full border-2 transition-all ${sel === h.id ? "scale-125 border-gold bg-gold/40" : seen.has(h.id) ? "border-gold/50 bg-gold/10" : "border-ivory/70 bg-obsidian/40 group-hover:border-gold"}`} />
                <span className={`pointer-events-none absolute left-1/2 top-6 -translate-x-1/2 whitespace-nowrap rounded bg-obsidian/85 px-1.5 py-0.5 text-[11px] text-ivory/85 ${sel === h.id ? "opacity-100" : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"}`}>{h.label}</span>
              </button>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button onClick={() => setStill(!still)} aria-pressed={still}>{still ? <Play className="mr-1.5 inline h-3.5 w-3.5" /> : <Pause className="mr-1.5 inline h-3.5 w-3.5" />}{still ? "Resume motion" : "Pause to examine"}</Button>
            <Button onClick={toggleSound} aria-pressed={sound}>{sound ? <Volume2 className="mr-1.5 inline h-3.5 w-3.5" /> : <VolumeX className="mr-1.5 inline h-3.5 w-3.5" />}{sound ? "Ambient on" : "Ambient sound"}</Button>
            <span className="ml-auto font-mono text-[11px] text-ivory/50">{seen.size} of {x.hotspots.length} explored{seen.size === x.hotspots.length ? " · complete" : ""}</span>
          </div>
          <ul className="mt-4 grid gap-1.5 sm:grid-cols-2" aria-label="Objects in this scene">
            {x.hotspots.map((h) => (
              <li key={h.id}><button onClick={() => choose(h.id)} className={`flex w-full items-center justify-between rounded-md border px-3 py-1.5 text-left text-sm ${sel === h.id ? "border-gold/50 text-gold" : "border-line/10 text-ivory/75 hover:border-gold/30"}`}>{h.label}{seen.has(h.id) && <Check className="h-3.5 w-3.5 text-gold/70" />}</button></li>
            ))}
          </ul>
        </div>

        <aside aria-live="polite" className="min-h-[18rem] rounded-xl border border-line/10 bg-obsidian/30 p-5">
          {!spot ? (
            <div><p className="font-serif text-2xl text-ivory">Choose an object</p><p className="mt-2 text-sm leading-relaxed text-ivory/60">{meta.grounding}</p></div>
          ) : (
            <div>
              <p className="meta">{spot.cite}</p>
              <h2 className="mt-1 font-serif text-3xl text-ivory">{spot.label}</h2>
              {spot.text ? (
                <figure className="mt-3"><blockquote className="manuscript !text-lg">{spot.text.body}</blockquote><figcaption className="mt-1 text-[11px] text-ivory/45">{spot.text.source}</figcaption></figure>
              ) : <p className="mt-3 text-sm leading-relaxed text-ivory/80">{spot.desc}<span className="mt-1 block text-[11px] text-ivory/45">Editorial description; no source wording is quoted.</span></p>}
              {spot.text && <p className="mt-3 text-sm leading-relaxed text-ivory/70">{spot.desc}</p>}
              {refOk && <div className="mt-3"><p className="meta mb-1">In your own translation</p><Passage refStr={spot.ref!} compact /></div>}
              <div className="mt-4"><Button variant="primary" onClick={() => void hear()}>{speaking === spot.id ? "Stop" : spot.text ? "Hear this passage" : "Hear this description"}</Button>{voiceNote && <p className="mt-1 text-[11px] text-ivory/50">{voiceNote}</p>}</div>
              <ul className="mt-5 space-y-3">{spot.notes.map((n, i) => <li key={i} className="flex gap-3"><ClaimBadge kind={n.kind} /><p className="text-sm leading-relaxed text-ivory/80">{n.text}</p></li>)}</ul>
            </div>
          )}
          <div className="mt-6 flex flex-wrap gap-4 border-t border-line/10 pt-3 text-xs">
            {meta.sourceEntry && <button onClick={() => go(`entry/${meta.sourceEntry}`)} className="text-gold hover:underline">Read the full source entry</button>}
            {meta.archive && <button onClick={() => go(`archive/${meta.archive}`)} className="text-gold hover:underline">In the archive</button>}
          </div>
        </aside>
      </div>

      <div className="mt-8 max-w-3xl">
        <AskPanel key={sel ?? "all"} scopeKey={`exp-${id}`} context={experienceContext(x, meta.title, spot ?? undefined)} label={spot ? `${spot.label} (${spot.cite})` : `${meta.title}: all objects and their cited passages`} suggestions={["What is this based on in the text?", "What is the artist's own addition here?", "Where do scholars disagree about this?"]} />
      </div>
    </div>
  );
}
