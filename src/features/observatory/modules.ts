import { Cloud, Coins, Eye, Feather, Flame, Infinity as InfinityIcon, Lightbulb, Moon, Scale, Shield, Sparkles, Sunrise, Swords, Wind } from "lucide-react";
import { WEALTH } from "./content/wealth";
import { WISDOM } from "./content/wisdom";
import { WITCHCRAFT } from "./content/witchcraft";
import { TOPICS } from "./topics";
import type { ObsModule, Section } from "./types";

/** Display order follows the Observatory brief. Hues are muted so they sit inside the existing gold/bronze palette. */
export const MODULES: ObsModule[] = [
  { id: "heaven", title: "Heaven", tagline: "Biblical teachings about heaven and eternal life", icon: Cloud, hue: "150 175 205", topicIds: ["heaven", "kingdom"], related: ["eternal-life", "resurrection", "angels"] },
  { id: "angels", title: "Angels", tagline: "Angelology and biblical angelic beings", icon: Feather, hue: "205 195 160", topicIds: ["angels"], related: ["heaven", "demons", "warfare"] },
  { id: "demons", title: "Demons", tagline: "Demonology and Christian interpretations of evil", icon: Flame, hue: "184 112 96", topicIds: ["demons"], related: ["witchcraft", "warfare", "angels"] },
  { id: "spirit", title: "Holy Spirit", tagline: "Pneumatology and spiritual gifts", icon: Wind, hue: "201 169 97", topicIds: ["spirit", "gifts"], related: ["wisdom", "revelation", "warfare"] },
  { id: "warfare", title: "Spiritual Warfare", tagline: "Biblical teachings about spiritual conflict", icon: Swords, hue: "170 125 105", topicIds: ["warfare"], related: ["demons", "witchcraft", "wisdom"] },
  { id: "witchcraft", title: "Witchcraft", tagline: "Biblical, historical, and theological study of witchcraft", icon: Moon, hue: "150 130 175", topicIds: [], related: ["demons", "warfare", "wisdom", "wealth"], deep: WITCHCRAFT },
  { id: "wisdom", title: "Wisdom", tagline: "Biblical wisdom, discernment, and practical judgment", icon: Lightbulb, hue: "214 184 112", topicIds: [], related: ["spirit", "revelation", "witchcraft", "wealth"], deep: WISDOM },
  { id: "wealth", title: "Wealth", tagline: "Biblical stewardship, prosperity, and economic ethics", icon: Coins, hue: "130 166 118", topicIds: [], related: ["wisdom", "judgment", "witchcraft", "spirit"], deep: WEALTH },
  { id: "dreams", title: "Dreams & Visions", tagline: "Biblical and theological approaches to dreams", icon: Sparkles, hue: "140 160 190", topicIds: ["dreams", "visions"], related: ["revelation", "wisdom", "soul"] },
  { id: "revelation", title: "Divine Revelation", tagline: "Revelation, prophecy, and theological discernment", icon: Eye, hue: "190 150 100", topicIds: ["revelation"], related: ["wisdom", "dreams", "spirit"] },
  { id: "soul", title: "The Soul", tagline: "Christian anthropology and the nature of the soul", icon: Shield, hue: "160 150 190", topicIds: ["soul"], related: ["resurrection", "eternal-life", "dreams"] },
  { id: "resurrection", title: "Resurrection", tagline: "Biblical resurrection theology", icon: Sunrise, hue: "220 170 110", topicIds: ["resurrection"], related: ["eternal-life", "heaven", "soul"] },
  { id: "judgment", title: "Judgment", tagline: "Biblical teachings about judgment", icon: Scale, hue: "165 160 150", topicIds: ["judgment"], related: ["eternal-life", "wealth", "heaven"] },
  { id: "eternal-life", title: "Eternal Life", tagline: "Christian eschatology and eternal life", icon: InfinityIcon, hue: "176 190 150", topicIds: ["eternal-life", "afterlife"], related: ["heaven", "resurrection", "judgment"] },
];

export const moduleById = (id: string) => MODULES.find((m) => m.id === id);
export const topicsOf = (m: ObsModule) => m.topicIds.map((id) => TOPICS.find((t) => t.id === id)!).filter(Boolean);
export const sectionOf = (m: ObsModule | undefined, id: string): Section | undefined => m?.deep?.sections.find((s) => s.id === id);

/** Flat text index for local search across the deep modules and legacy topics. */
export interface SearchHit { module: string; section?: string; title: string; kind: string; snippet: string }
export function searchObservatory(q: string): SearchHit[] {
  const words = q.toLowerCase().split(/\s+/).filter((w) => w.length > 1);
  if (!words.length) return [];
  const hits: (SearchHit & { score: number })[] = [];
  const score = (text: string, weight: number) => words.reduce((s, w) => s + (text.toLowerCase().includes(w) ? weight : 0), 0);
  const snip = (text: string) => {
    const i = Math.max(0, text.toLowerCase().indexOf(words[0]));
    return (i > 40 ? "…" : "") + text.slice(Math.max(0, i - 40), i + 140).replace(/[#*_`>]/g, "") + "…";
  };
  for (const m of MODULES) {
    for (const s of m.deep?.sections ?? []) {
      const base = score(s.title + " " + s.kicker, 3) + score(s.intro, 1);
      if (base) hits.push({ module: m.id, section: s.id, title: `${m.title} · ${s.title}`, kind: "Section", snippet: snip(s.intro), score: base + 2 });
      for (const a of s.articles) {
        const sc = score(a.title, 3) + score(a.body, 1);
        if (sc >= Math.min(words.length, 2)) hits.push({ module: m.id, section: s.id, title: `${m.title} · ${a.title}`, kind: "Article", snippet: snip(a.body), score: sc });
      }
      for (const r of s.references) {
        const sc = score(r.cite, 2);
        if (sc >= words.length) hits.push({ module: m.id, section: s.id, title: `${m.title} · ${s.title}`, kind: "Source", snippet: r.cite, score: sc });
      }
    }
    for (const t of topicsOf(m)) {
      const sc = score(t.title + " " + t.summary, 3) + score(t.historical + t.scholarship, 1);
      if (sc) hits.push({ module: m.id, title: `${m.title} · ${t.title}`, kind: "Topic", snippet: t.summary, score: sc });
    }
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, 24);
}
