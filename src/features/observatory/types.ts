import type { LucideIcon } from "lucide-react";

/** What kind of claim an article is making; rendered as a badge so history, text and theology are never blurred. */
export type Lens = "text" | "history" | "theology" | "scholarship" | "pastoral";

export interface Article { id: string; title: string; lens: Lens; body: string }
export interface ScriptureNote { ref: string; note: string }
export interface Interpretation { tradition: string; view: string }
export interface SourceRef {
  cite: string;
  kind: "primary" | "scholarship" | "church-document" | "reference";
  /** How the reader can get it: public-domain online, bundled in the local Library, or a published work to find. */
  access?: "public-domain" | "in-library" | "published";
  note?: string;
}
export interface Related { module: string; section?: string; label?: string }

export interface Section {
  id: string; title: string; kicker: string;
  intro: string; objectives: string[];
  articles: Article[];
  scripture: ScriptureNote[];
  historical: string;
  interpretations: Interpretation[];
  references: SourceRef[];
  related: Related[];
  questions: string[];
  glossary?: { term: string; def: string }[];
}

export interface DeepModule {
  /** Markdown shown on the module home above the section catalog. */
  introduction: string;
  /** Plain-language statement of how this module handles its subject; shown prominently. */
  stance: { title: string; points: string[] };
  sections: Section[];
  /** Live disputes within the subject, shown under the Debates tab like the original topics. */
  debates: { question: string; positions: string[] }[];
  /** Instructions given to the local model, in addition to the app-wide safeguards. */
  tutorRules: string;
  tutorQuestions: string[];
}

export interface ObsModule {
  id: string; title: string; tagline: string; icon: LucideIcon;
  /** RGB triplet for the module's accent, e.g. "201 169 97". */
  hue: string;
  /** Ids of legacy overview topics (topics.ts) this module presents. */
  topicIds: string[];
  /** Linked modules shown as "Related". */
  related: string[];
  deep?: DeepModule;
}
