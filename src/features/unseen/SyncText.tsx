"use client";
import { useMemo } from "react";

/** Where the narration is now: a fraction of the spoken time (offline voice, estimated) or a character index (system voice, exact). */
export type Pos = { kind: "frac"; value: number } | { kind: "char"; index: number } | null;

interface Word { text: string; start: number; end: number; w0: number; w1: number }

/** Splits into words, weighting each by length and trailing punctuation, which is how long a speaker roughly takes to say it. */
export function tokenize(text: string): Word[] {
  const words: Word[] = []; const re = /\S+/g; let m: RegExpExecArray | null; let acc = 0;
  while ((m = re.exec(text))) {
    const t = m[0]; const pause = /[.!?]["')\]]?$/.test(t) ? 6 : /[,;:]["')\]]?$/.test(t) ? 3 : 0;
    const letters = t.replace(/[^\p{L}\p{N}]/gu, "").length;
    const wt = letters ? letters + 1 + pause : 0; // bare punctuation such as "…" takes no time
    words.push({ text: t, start: m.index, end: m.index + t.length, w0: acc, w1: acc + wt }); acc += wt;
  }
  return words.map((w) => ({ ...w, w0: acc ? w.w0 / acc : 0, w1: acc ? w.w1 / acc : 1 }));
}

export function currentWord(words: Word[], pos: Pos): number {
  if (!pos) return -1;
  if (pos.kind === "char") { for (let i = words.length - 1; i >= 0; i--) if (pos.index >= words[i].start) return i; return 0; }
  for (let i = 0; i < words.length; i++) if (pos.value < words[i].w1) return i;
  return words.length - 1;
}

/** The English reading with the word being spoken highlighted and earlier words softened. Plain text when nothing is playing. */
export function SyncText({ text, pos, className = "" }: { text: string; pos: Pos; className?: string }) {
  const words = useMemo(() => tokenize(text), [text]);
  const cur = currentWord(words, pos);
  return (
    <p className={className} aria-live="off">
      {words.map((w, i) => (
        <span key={i} className={cur < 0 ? "" : i === cur ? "rounded bg-gold/25 text-ivory" : i < cur ? "text-ivory/45" : ""}>{w.text}{i < words.length - 1 ? " " : ""}</span>
      ))}
    </p>
  );
}
