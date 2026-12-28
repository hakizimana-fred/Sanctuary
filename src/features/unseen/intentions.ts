import type { Intention } from "./types";

export const INTENTIONS: Intention[] = [
  { id: "wealth", title: "Wealth & Provision", blurb: "How ancient peoples asked for daily bread, honest gain and enough to share, and what their texts warn about riches." },
  { id: "protection", title: "Protection", blurb: "Blessings, psalms and amulet texts used to ask for safety, from Jerusalem silver scrolls to early Christian prayers." },
  { id: "wisdom", title: "Wisdom & Understanding", blurb: "Prayers for insight, and what the sages said wisdom is." },
  { id: "healing", title: "Healing & Restoration", blurb: "Texts about sickness, recovery and the communities that prayed over the ill." },
  { id: "peace", title: "Peace & Freedom from Fear", blurb: "Psalms, letters and visions written to quiet anxiety." },
  { id: "guidance", title: "Guidance & Direction", blurb: "Asking for a path: proverbs, prayers and what ancient divination sought." },
  { id: "gratitude", title: "Gratitude", blurb: "Thanksgiving from Amarna to the early church to Hermetic circles." },
  { id: "growth", title: "Spiritual Growth", blurb: "Self-examination, devotion and the long work of becoming." },
  { id: "encounter", title: "Divine Encounters", blurb: "Throne visions and heavenly journeys: what ancient seers said they saw." },
];

export const intentionById = (id: string) => INTENTIONS.find((i) => i.id === id);
