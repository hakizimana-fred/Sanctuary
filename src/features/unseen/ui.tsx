"use client";
import { Bookmark, BookmarkCheck, Loader2, Pause, Play, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { create } from "zustand";
import { call } from "@/lib/rpc";
import type { Pos } from "./SyncText";
import type { ClaimKind, Entry } from "./types";

/** Claim-type badges: fact, scholarship, belief and speculation are never presented in the same voice. */
const CLAIM: Record<ClaimKind, { label: string; cls: string; help: string }> = {
  primary: { label: "Primary source", cls: "border-gold/50 text-gold", help: "What an ancient text or manuscript itself says." },
  academic: { label: "Academic research", cls: "border-forest/80 text-ivory/80 bg-forest/30", help: "A modern scholarly interpretation. Scholars may disagree." },
  religious: { label: "Religious interpretation", cls: "border-bronze/60 text-parchment", help: "How a faith tradition understands the text. A belief, not a historical finding." },
  speculation: { label: "Modern speculation", cls: "border-slate/50 text-slate", help: "A popular or unsupported claim, listed so it can be recognised." },
};
export function ClaimBadge({ kind }: { kind: ClaimKind }) {
  const c = CLAIM[kind];
  return <span title={c.help} className={`inline-block shrink-0 rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider ${c.cls}`}>{c.label}</span>;
}

export function Confidence({ level, note }: { level: "high" | "medium" | "low"; note?: string }) {
  const label = { high: "Well documented", medium: "Partly documented", low: "Uncertain" }[level];
  return <span title={note} className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-ivory/55"><span className={`h-1.5 w-1.5 rounded-full ${level === "high" ? "bg-gold" : level === "medium" ? "bg-bronze" : "bg-slate"}`} />{label}</span>;
}

export function Tradition({ collection, children }: { collection: "christian" | "comparative"; children: string }) {
  return (
    <span className={`inline-block rounded border px-1.5 py-0.5 text-[11px] ${collection === "christian" ? "border-gold/40 text-gold/90" : "border-slate/50 text-ivory/70"}`} title={collection === "christian" ? "Christian Exploration" : "Historical Comparative Archive: not presented as Christian teaching"}>{children}</span>
  );
}

export const COLLECTION_LABEL = { christian: "Christian Exploration", comparative: "Historical Comparative Archive" } as const;

interface Bm { ids: string[]; loaded: boolean; load: () => Promise<void>; toggle: (id: string) => Promise<void> }
export const useBookmarks = create<Bm>((set, get) => ({
  ids: [], loaded: false,
  load: async () => { try { set({ ids: await call<string[]>("unseen.bookmarks"), loaded: true }); } catch { set({ loaded: true }); } },
  toggle: async (id) => { const on = await call<boolean>("unseen.bookmark", { entryId: id }); set({ ids: on ? [id, ...get().ids] : get().ids.filter((x) => x !== id) }); },
}));

export function BookmarkButton({ id }: { id: string }) {
  const { ids, loaded, load, toggle } = useBookmarks();
  useEffect(() => { if (!loaded) void load(); }, [loaded, load]);
  const on = ids.includes(id);
  return (
    <button onClick={() => void toggle(id).catch(() => {})} aria-pressed={on} aria-label={on ? "Remove bookmark" : "Bookmark"} title={on ? "Remove bookmark" : "Bookmark"}
      className={`rounded-md border p-1.5 ${on ? "border-gold/50 text-gold" : "border-line/20 text-ivory/60 hover:text-ivory"}`}>
      {on ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
    </button>
  );
}

/**
 * Reads the English aloud with the offline Pastor voices. If the local voice engine is not installed it falls back to the
 * system voice. Either way this is a modern synthetic voice reading a translation, not ancient or reconstructed speech.
 */
// The Piper render wraps the speech in silence (see PAUSES.scripture in tts.ts); highlighting skips it so words line up.
const LEAD_S = 0.7, TAIL_S = 1.1;

export function Narration({ text, label, onPos }: { text: string; label: string; onPos?: (p: Pos) => void }) {
  const el = useRef<HTMLAudioElement>(null);
  const [state, setState] = useState<"idle" | "loading" | "playing" | "paused">("idle");
  const [mode, setMode] = useState<"local" | "system" | null>(null);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => () => { window.speechSynthesis?.cancel(); el.current?.pause(); }, []);
  const report = useRef(onPos); report.current = onPos;
  useEffect(() => {
    if (state !== "playing" || mode !== "local") return;
    let raf = 0;
    const tick = () => {
      const a = el.current;
      if (a && a.duration > LEAD_S + TAIL_S) report.current?.({ kind: "frac", value: Math.min(1, Math.max(0, (a.currentTime - LEAD_S) / (a.duration - LEAD_S - TAIL_S))) });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [state, mode]);
  useEffect(() => { if (state === "idle") report.current?.(null); }, [state]);
  useEffect(() => { stop(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [text]);

  function stop() { window.speechSynthesis?.cancel(); const a = el.current; if (a) { a.pause(); a.currentTime = 0; } setState("idle"); }
  function speakSystem() {
    if (!("speechSynthesis" in window)) { setNote("No voice is available. Install the offline voices from the Virtual Pulpit setup."); setState("idle"); return; }
    const u = new SpeechSynthesisUtterance(text); u.lang = "en-US"; u.rate = 0.9;
    u.onend = () => setState("idle"); u.onerror = () => setState("idle");
    u.onboundary = (ev) => { if (ev.name === "word" || ev.name === undefined) report.current?.({ kind: "char", index: ev.charIndex }); };
    setMode("system"); window.speechSynthesis.cancel(); window.speechSynthesis.speak(u); setState("playing");
  }
  async function play() {
    setNote(null);
    if (state === "paused") { if (mode === "system") window.speechSynthesis.resume(); else void el.current?.play(); setState("playing"); return; }
    setState("loading");
    try {
      const r = await call<{ url: string }>("unseen.narrate", { text });
      const a = el.current!; a.src = r.url; setMode("local"); await a.play(); setState("playing");
    } catch (e) {
      setNote(`Offline voice unavailable (${e instanceof Error ? e.message.split("\n")[0] : "error"}). Using the system voice.`);
      speakSystem();
    }
  }
  function pause() { if (mode === "system") window.speechSynthesis.pause(); else el.current?.pause(); setState("paused"); }

  return (
    <div className="rounded-lg border border-line/10 bg-obsidian/40 px-4 py-3">
      <div className="flex items-center gap-2">
        {state === "playing" ? <button onClick={pause} aria-label="Pause" className="rounded-full border border-gold/50 p-2 text-gold"><Pause className="h-4 w-4" /></button>
          : <button onClick={() => void play()} aria-label={`Listen: ${label}`} disabled={state === "loading"} className="rounded-full border border-gold/50 p-2 text-gold disabled:opacity-50">{state === "loading" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}</button>}
        <button onClick={stop} aria-label="Stop" disabled={state === "idle"} className="rounded-full border border-line/20 p-2 text-ivory/60 disabled:opacity-30"><Square className="h-4 w-4" /></button>
        <div className="ml-2 min-w-0 flex-1">
          <p className="text-sm text-ivory/85">Listen to the English reading</p>
          <p className="text-[11px] text-ivory/50">A modern synthetic voice reading a translation. It is not ancient or reconstructed pronunciation.</p>
        </div>
      </div>
      {note && <p role="status" className="mt-2 text-[11px] text-ivory/55">{note}</p>}
      <audio ref={el} onEnded={() => setState("idle")} onError={() => { if (mode === "local" && state !== "idle") setState("idle"); }} className="hidden" />
    </div>
  );
}

export function narrationText(e: Entry): string | null {
  return e.translation ? e.translation.text.replace(/…/g, " ") : null;
}
