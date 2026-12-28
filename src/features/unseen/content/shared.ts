import type { Pronunciation, Translation } from "../types";

export const P_GREEK: Pronunciation = {
  kind: "reconstructed",
  note: "The romanisation follows a simplified scholarly convention for Koine Greek (η as ē, υ as y, ω as ō). How first-century speakers actually sounded is reconstructed from papyri and inscriptions; it differed from modern Greek and from the “Erasmian” classroom pronunciation. Treat the sound as an estimate, not a certainty.",
};
export const P_HEBREW: Pronunciation = {
  kind: "conventional",
  note: "Vowels follow the medieval Tiberian pointing as read in modern synagogue and Israeli usage. Pronunciation in the biblical period is reconstructed and uncertain in detail. The divine name YHWH is traditionally read aloud as Adonai; its original vowels are not known.",
};
export const P_ARAMAIC: Pronunciation = {
  kind: "conventional",
  note: "Follows the traditional liturgical reading of the Aramaic of the Kaddish. Spoken Aramaic of the period varied by region and is only partly reconstructible.",
};
export const P_EGYPTIAN: Pronunciation = {
  kind: "unknown",
  note: "Egyptian writing did not record vowels. Any spoken form (the “e” inserted between consonants in textbooks) is an Egyptologists' convention for reading aloud, not a reconstruction of ancient speech. No pronunciation is offered here.",
};
export const P_NONE: Pronunciation = {
  kind: "none",
  note: "No original-language wording is bundled for this entry, so there is nothing to pronounce. The narration reads English only.",
};

export const kjv = (text: string): Translation => ({ text, source: "King James Version (1769 text), public domain", publicDomain: true });
export const gloss = (text: string): Translation => ({ text, source: "Editorial literal gloss written for this app from the original wording; not a published translation", publicDomain: true });
export const paraphrase = (text: string): Translation => ({ text, source: "Editorial paraphrase of the sense of well-attested lines; not a quotation of any published translation", publicDomain: true });
export const charles = (text: string): Translation => ({ text, source: "After R. H. Charles, The Book of Enoch (1917), public domain", publicDomain: true });

export const CHECK_QUOTE = "English wording of public-domain translations was transcribed for this app; check it against the cited edition before quoting it in your own work.";
