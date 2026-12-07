"use client";
import { useState } from "react";
import { Passage } from "@/components/scripture/Passage";
import { Button, ErrorNote, GlassPanel, inputCls } from "@/components/ui";
import { call } from "@/lib/rpc";
import { LIBRARY_CATEGORIES, PRAYER_LIBRARY, type LibraryPrayer } from "./library";

const attribution = (p: LibraryPrayer) => p.source.kind === "published" ? `${p.source.author}, ${p.source.work}` : p.source.kind === "scripture" ? "Scripture" : "Original prayer written for The Sanctuary";

/** Bundled, attributed prayers. Saving copies one into the user's own (optionally encrypted) prayers; the attribution travels with it. */
export function PrayerLibrary() {
  const [cat, setCat] = useState<string>(""); const [saved, setSaved] = useState<string | null>(null); const [err, setErr] = useState<string | null>(null);
  const shown = PRAYER_LIBRARY.filter((p) => !cat || p.category === cat);
  const save = async (p: LibraryPrayer) => {
    try {
      const body = p.source.kind === "scripture" ? `${p.body}\n\n(${p.ref})` : `${p.body}\n\n— ${attribution(p)}`;
      await call("prayer.save", { category: p.category, title: p.title, body, scriptureRef: p.ref, aiGenerated: false });
      setSaved(p.id); setErr(null);
    } catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Prayer category" className={`${inputCls} !w-64`}><option value="">All categories ({PRAYER_LIBRARY.length})</option>{LIBRARY_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
        <p className="text-xs text-ivory/50">Prayers marked “original” were written for this app. Published prayers are public-domain texts with their source. Nothing here is attributed to anyone who did not write it.</p>
      </div>
      <ErrorNote error={err} />
      <div className="grid gap-4 lg:grid-cols-2">{shown.map((p) => (
        <GlassPanel key={p.id} className="p-5">
          <p className="meta">{p.category}</p><h3 className="mt-1 font-serif text-xl">{p.title}</h3>
          {p.source.kind === "scripture" ? <div className="mt-3 space-y-2"><p className="text-sm text-ivory/70">{p.body}</p>{p.ref && <Passage refStr={p.ref} compact />}</div>
            : <><p className="scripture mt-3 whitespace-pre-wrap !text-base">{p.body}</p>{p.ref && <p className="mt-2 text-xs text-ivory/45">Pairs with {p.ref}</p>}</>}
          <p className="mt-3 text-[11px] text-ivory/45">{p.source.kind === "original" ? p.source.note : p.source.kind === "published" ? `${p.source.author} — ${p.source.work}. ${p.source.note}` : "Scripture: the text shown comes from your selected Bible translation."}</p>
          <div className="mt-3 flex items-center gap-3"><Button onClick={() => save(p)}>Save to my prayers</Button>{saved === p.id && <span className="text-xs text-gold">Saved</span>}</div>
        </GlassPanel>
      ))}</div>
    </div>
  );
}
