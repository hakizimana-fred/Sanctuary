"use client";
import { useState } from "react";
import { Passage } from "@/components/scripture/Passage";
import { Markdown } from "@/components/ui";
import { GlassPanel } from "@/components/ui";
import { LEARN } from "./learn";

/** Bundled recovery education: readable offline, no sign-in, no scoring. */
export function Learn() {
  const [open, setOpen] = useState<string>(LEARN[0].id);
  const cur = LEARN.find((l) => l.id === open) ?? LEARN[0];
  return (
    <div className="grid gap-5 lg:grid-cols-[17rem_1fr]">
      <nav aria-label="Recovery topics" className="space-y-1">{LEARN.map((l) => (
        <button key={l.id} onClick={() => setOpen(l.id)} className={`w-full rounded-md px-3 py-2 text-left text-sm ${l.id === open ? "bg-charcoal text-gold" : "text-ivory/70 hover:bg-charcoal/60"}`}>{l.title}</button>
      ))}</nav>
      <GlassPanel className="max-w-3xl p-6">
        <p className="meta">Understanding recovery</p><h2 className="mt-1 font-serif text-3xl">{cur.title}</h2><p className="mt-1 text-ivory/60">{cur.summary}</p>
        <div className="mt-4 space-y-3 text-sm leading-relaxed text-ivory/85">{cur.body.map((p, i) => <Markdown key={i} text={p} />)}</div>
        <p className="meta mb-1 mt-5">Try this</p><ul className="list-disc space-y-1 pl-5 text-sm text-ivory/80">{cur.steps.map((s) => <li key={s}>{s}</li>)}</ul>
        <p className="meta mb-2 mt-5">Scripture for reflection</p><div className="space-y-2">{cur.refs.map((r) => <Passage key={r} refStr={r} compact />)}</div>
        <p className="mt-5 text-[11px] text-ivory/40">Original educational text written for The Sanctuary (AI-assisted), summarising commonly used ideas; named works are cited where an idea has an origin. This is not medical or psychological treatment.</p>
      </GlassPanel>
    </div>
  );
}
