import type { Entry } from "./types";
import type { Immersive, Hotspot } from "./types";

const RULES = [
  "You are answering questions about one historical source record in THE UNSEEN, a library of ancient religious texts.",
  "Answer ONLY from the record below and from well-established scholarship. If the record does not cover the question, say so plainly instead of guessing.",
  "Cite the supplied sources as [S1], [S2] and so on. Never invent a quotation, a manuscript, a date, a citation or a scholar's opinion.",
  "Label each claim as primary source, academic research, religious interpretation or modern speculation. Show disagreement where the record lists it.",
  "Never say or imply that reciting a text guarantees wealth, healing, protection or supernatural access.",
  "Do not present non-Christian practices as Christian teaching. Do not claim to know the unseen world, or to identify spirits or demons.",
].join("\n");

export function entryContext(e: Entry): string {
  return [
    RULES, "",
    `RECORD: ${e.title} (${e.citation})`,
    `Collection: ${e.collection === "christian" ? "Christian Exploration" : "Historical Comparative Archive"}; tradition: ${e.tradition}; period: ${e.period}; language: ${e.language}; canonical status: ${e.canonicalStatus}`,
    e.original ? `Original: ${e.original.text}` : "Original text: not bundled.",
    e.translation ? `English (${e.translation.source}): ${e.translation.text}` : "English: not bundled.",
    `Purpose: ${e.purpose}`, `Context: ${e.context}`,
    "Notes:", ...e.notes.map((n) => `- [${n.kind}] ${n.text}`),
    ...(e.disputes ?? []).map((d) => `Disputed: ${d.question} Positions: ${d.positions.join(" | ")}`),
    `Pronunciation: ${e.pronunciation.note}`,
    "Sources:", ...e.sources.map((s, i) => `[S${i + 1}] ${s.cite}`),
  ].join("\n");
}

export function experienceContext(x: Immersive, title: string, spot?: Hotspot): string {
  const hs = spot ? [spot] : x.hotspots;
  return [
    RULES, "",
    `RECORD: the immersive reconstruction "${title}". ${x.frame}`,
    "Each object below is grounded in the cited passage. Anything beyond the cited passage is the app's artistic choice and must be described as such.",
    ...hs.flatMap((h, i) => [`Object ${i + 1}: ${h.label} (${h.cite})`, h.text ? `Text (${h.text.source}): ${h.text.body}` : `Description: ${h.desc}`, ...h.notes.map((n) => `- [${n.kind}] ${n.text}`)]),
    "Sources:", ...hs.map((h, i) => `[S${i + 1}] ${h.cite}`),
  ].join("\n");
}
