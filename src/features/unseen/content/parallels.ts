import type { Parallel } from "../types";

/** Hand-curated links between entries. Each states the specific connection, so a link is an argument a reader can check, not a similarity score. Links are listed once and shown both ways. */
const LINKS: [string, string, string][] = [
  ["lords-prayer", "didache-8", "The Didache preserves a variant of the same prayer, with a doxology, and tells believers to pray it three times a day."],
  ["lords-prayer", "kaddish", "Both ask that God's name be made holy and his kingdom come; scholars see a shared stock of Jewish prayer language."],
  ["isaiah-6", "revelation-4", "Revelation 4:8 takes the seraphim's “holy, holy, holy” from Isaiah 6:3 and gives it to the four living creatures."],
  ["isaiah-6", "enoch-14", "Both are throne visions in which the seer is overwhelmed and sees only a part of God's glory."],
  ["revelation-4", "enoch-14", "The crystal throne, fire and attendant beings in Revelation 4 have close precedents in 1 Enoch 14."],
  ["revelation-4", "revelation-21", "The throne of chapter 4 reappears in the city of chapter 22; the book frames its visions with it."],
  ["psalm-91", "11q11", "11Q11 ends with a form of Psalm 91, used as a protective recitation."],
  ["numbers-6", "ketef-hinnom", "The Ketef Hinnom silver scrolls contain wording closely related to the priestly blessing."],
  ["james-1-5", "wisdom-7-7", "Both present wisdom as given in answer to prayer; James draws on the Jewish wisdom tradition, of which Wisdom is part."],
  ["proverbs-3-5", "james-1-5", "Both treat wisdom as dependence on God, not only as human cleverness."],
  ["tobit-4", "matthew-6-33", "Tobit's “treasure against the day of necessity” and Jesus' teaching on treasure in heaven (Matthew 6:19–21) draw on the same Jewish teaching on almsgiving."],
  ["proverbs-10-22", "matthew-6-33", "Both place provision under God's blessing and not human anxiety."],
  ["matthew-6-33", "philippians-4-6", "Both answer anxiety (merimna) with trust and prayer."],
  ["apocalypse-paul", "apocalypse-peter", "Both are early Christian tours of the afterlife; scholars debate how far the Apocalypse of Paul depends on the Apocalypse of Peter."],
  ["apocalypse-paul", "enoch-2", "Both place paradise in the third heaven; Paul's own mention of a third heaven (2 Corinthians 12:2–4) is the starting point for the Apocalypse of Paul."],
  ["enoch-2", "enoch-14", "Both are Enoch ascents. 2 Enoch develops the tour of heavens that 1 Enoch only begins."],
  ["enoch-1", "enoch-14", "Both are in the Book of Watchers, the earliest section of 1 Enoch."],
  ["enoch-2", "mithras-liturgy", "Both involve a journey through the heavens to a divine presence, though the traditions are unrelated."],
  ["bod-125", "bod-30b", "Spell 30B is the heart's protective spell for the weighing of the heart in Spell 125."],
  ["hermetic-thanks", "prayer-paul-nhc", "Both are prayers from the Nag Hammadi codices, from different traditions (Hermetic and Valentinian)."],
      ["shema", "lords-prayer", "Jesus quotes the Shema as the first commandment (Mark 12:29–30), and the Lord's Prayer sits within this Jewish devotional world."],
  ["ephesians-6", "11q11", "Both belong to worldviews in which evil has a spiritual dimension and protective words are recited, in different traditions."],
    ["sub-tuum", "jesus-prayer", "Both are short early Christian prayers asking for mercy or rescue in time of need."],
];

export function parallelsOf(id: string): Parallel[] {
  return LINKS.filter(([a, b]) => a === id || b === id).map(([a, b, why]) => ({ id: a === id ? b : a, why }));
}
export const ALL_LINKS = LINKS;
