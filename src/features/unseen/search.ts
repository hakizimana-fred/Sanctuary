import { ARCHIVE } from "./content/archive";
import { CHRISTIAN } from "./content/christian";
import { COMPARATIVE } from "./content/comparative";
import type { ArchiveSource, Entry } from "./types";

export const ENTRIES: Entry[] = [...CHRISTIAN, ...COMPARATIVE];
export const entryById = (id: string) => ENTRIES.find((e) => e.id === id);

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const words = (q: string) => norm(q).split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 1);

const entryText = (e: Entry) => norm([e.title, e.tradition, e.citation, e.period, e.language, e.purpose, e.context, e.translation?.text ?? "", e.transliteration ?? "", e.notes.map((n) => n.text).join(" "), e.sources.map((s) => s.cite).join(" ")].join(" "));
const entryTitle = (e: Entry) => norm(`${e.title} ${e.citation} ${e.tradition}`);
const archiveText = (a: ArchiveSource) => norm([a.title, a.tradition, a.author, a.origin, a.summary, a.manuscripts, a.commentary.map((n) => n.text).join(" ")].join(" "));

export type Hit = { type: "entry"; entry: Entry; score: number } | { type: "archive"; source: ArchiveSource; score: number };

/** Scores every word of the query, weighting title and citation above body text. A query word that matches nothing excludes the result. */
export function search(q: string): Hit[] {
  const ws = words(q);
  if (!ws.length) return [];
  const hits: Hit[] = [];
  for (const e of ENTRIES) {
    const t = entryText(e), h = entryTitle(e); let score = 0, ok = true;
    for (const w of ws) { if (h.includes(w)) score += 5; else if (t.includes(w)) score += 1; else { ok = false; break; } }
    if (ok) hits.push({ type: "entry", entry: e, score });
  }
  for (const a of ARCHIVE) {
    const t = archiveText(a), h = norm(a.title); let score = 0, ok = true;
    for (const w of ws) { if (h.includes(w)) score += 5; else if (t.includes(w)) score += 1; else { ok = false; break; } }
    if (ok) hits.push({ type: "archive", source: a, score });
  }
  return hits.sort((a, b) => b.score - a.score);
}

export const entriesFor = (intention: string) => ENTRIES.filter((e) => e.intentions.includes(intention as never));
