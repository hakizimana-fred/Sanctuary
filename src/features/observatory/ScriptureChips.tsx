"use client";
import { useState } from "react";
import { Passage, refLabel } from "@/components/scripture/Passage";
import type { ScriptureNote } from "./types";

/** Reference chips that expand to the passage text from the reader's own imported translation. */
export function ScriptureChips({ items }: { items: ScriptureNote[] }) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <div className="max-w-3xl">
      <ul className="grid gap-1.5">
        {items.map((s) => (
          <li key={s.ref}>
            <button onClick={() => setOpen(open === s.ref ? null : s.ref)} aria-expanded={open === s.ref}
              className={`flex w-full items-baseline gap-3 rounded-md border px-3 py-2 text-left text-sm transition-colors ${open === s.ref ? "border-gold/40 bg-charcoal" : "border-line/10 hover:bg-charcoal/50"}`}>
              <span className="shrink-0 font-mono text-xs text-gold">{refLabel(s.ref)}</span>
              <span className="text-ivory/65">{s.note}</span>
            </button>
            {open === s.ref && <Passage refStr={s.ref} compact className="mt-1.5" />}
          </li>
        ))}
      </ul>
    </div>
  );
}
