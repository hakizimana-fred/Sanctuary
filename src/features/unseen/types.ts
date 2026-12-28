/**
 * THE UNSEEN content model. Every entry is a source record: nothing is displayed without its tradition, provenance,
 * confidence level and the kind of claim each note makes. Text that is not reproduced (e.g. under copyright) is
 * simply absent and the entry says so; wording is never invented to fill a gap.
 */
export type CollectionId = "christian" | "comparative";

export type IntentionId =
  | "wealth" | "protection" | "wisdom" | "healing" | "peace"
  | "guidance" | "deliverance" | "gratitude" | "growth" | "encounter";

/** What kind of statement a note is. Rendered as a badge so fact, belief and speculation are never blurred. */
export type ClaimKind = "primary" | "academic" | "religious" | "speculation";

export interface Note { kind: ClaimKind; text: string }

export interface Segment {
  /** Original-language words for this phrase. */
  orig: string;
  translit: string;
  /** Literal gloss of this phrase, not a polished translation. */
  gloss: string;
}

export interface Pronunciation {
  /** "conventional" = a modern scholarly or liturgical convention; "reconstructed" = scholarly estimate of ancient sound; "unknown" = vowels not recorded. */
  kind: "conventional" | "reconstructed" | "unknown" | "none";
  note: string;
}

export interface SourceRef {
  cite: string;
  /** primary = ancient witness or standard edition; scholarship = modern study; reference = encyclopaedic. */
  type: "primary" | "scholarship" | "reference";
  note?: string;
}

export interface Translation {
  text: string;
  /** Who produced the English. "Editorial gloss" means a literal rendering written for this app from the original wording. */
  source: string;
  publicDomain: boolean;
}

export interface Entry {
  id: string;
  title: string;
  collection: CollectionId;
  /** Always shown next to the title; never leave the reader to infer it. */
  tradition: string;
  kind: "scripture" | "prayer" | "hymn" | "liturgy" | "inscription" | "ritual-text" | "vision" | "explainer";
  period: string;
  language: string;
  intentions: IntentionId[];
  /** Standard citation, e.g. "Matthew 6:9–13". When it parses as a Bible reference the reader's own translation can be shown too. */
  citation: string;
  scriptureRef?: string;
  original?: { text: string; rtl?: boolean; note?: string };
  transliteration?: string;
  translation?: Translation;
  /** Present only when the original wording is bundled; each row is a phrase with its literal gloss. */
  segments?: Segment[];
  pronunciation: Pronunciation;
  /** What the words were historically used for, in the practitioners' own terms. */
  purpose: string;
  context: string;
  canonicalStatus: string;
  notes: Note[];
  /** Places where specialists genuinely disagree. */
  disputes?: { question: string; positions: string[] }[];
  sources: SourceRef[];
  confidence: "high" | "medium" | "low";
  confidenceNote: string;
  /** Why the app does not print a text, when it does not. */
  textNote?: string;
  reflection: string;
}

export interface ArchiveSource {
  id: string;
  title: string;
  tradition: string;
  collection: CollectionId;
  period: string;
  author: string;
  origin: string;
  languages: string;
  manuscripts: string;
  canonical: string;
  summary: string;
  commentary: Note[];
  translations: { cite: string; publicDomain: boolean; note?: string }[];
  /** Named repositories where the public-domain edition or digitised manuscript can be found. Plain names only: the app is offline. */
  access: string[];
  /** Entry ids from the recitation library that draw on this source. */
  entries: string[];
  sources: SourceRef[];
  confidence: "high" | "medium" | "low";
}

export interface Intention { id: IntentionId; title: string; blurb: string }

export interface Experience {
  id: string; title: string; source: string; sourceEntry?: string; archive?: string;
  grounding: string; elements: string[]; caution: string;
}

/** One examinable object in an immersive scene. Text is shown only when it is public-domain wording we can stand behind; otherwise `desc` is an editorial description. */
export interface Hotspot {
  id: string; label: string;
  /** Position on the scene, percent from the top-left. Also the position of the voice in the stereo field. */
  x: number; y: number;
  cite: string;
  ref?: string;
  text?: { body: string; source: string };
  desc: string;
  notes: Note[];
}

export interface Immersive {
  id: string;
  hotspots: Hotspot[];
  /** Ambient preset from the Heaven Room sound engine. */
  preset: string;
  /** The honest framing shown over the scene. */
  frame: string;
}

export interface Parallel { id: string; why: string }

/** How a statement about a subject stands relative to the Christian canon. Shown on every layer so biblical description, other ancient texts and later tradition are never blurred. */
export type Tier = "biblical" | "deuterocanonical" | "noncanonical" | "later" | "comparative";

export interface Layer {
  tier: Tier;
  /** A paraphrase written for this app. Scripture is never quoted here; the reader's own translation can be shown via `ref`. */
  text: string;
  cite: string;
  ref?: string;
}

export type ExploreSection = "realms" | "angels" | "beings" | "visions";

export interface Subject {
  id: string;
  section: ExploreSection;
  title: string;
  kicker: string;
  summary: string;
  layers: Layer[];
  context: string;
  notes: Note[];
  disputes?: { question: string; positions: string[] }[];
  sources: SourceRef[];
  related: { entries?: string[]; experiences?: string[]; archive?: string[]; subjects?: string[] };
  confidence: "high" | "medium" | "low";
}
