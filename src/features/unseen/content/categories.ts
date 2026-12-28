import type { Entry } from "../types";

/** The eight recitation groupings. An entry can sit in more than one; membership is by explicit id so nothing is guessed from wording. */
export const RECITATION_GROUPS: { id: string; title: string; ids: string[] }[] = [
  { id: "biblical-prayers", title: "Biblical Prayers", ids: ["lords-prayer", "psalm-23", "psalm-91", "psalm-103", "numbers-6", "philippians-4-6", "james-1-5", "wisdom-7-7", "tobit-4"] },
  { id: "spoken-scripture", title: "Spoken Scripture", ids: ["proverbs-10-22", "proverbs-3-5", "matthew-6-33", "psalm-23", "psalm-91", "psalm-103", "ephesians-6", "james-5-14", "shema"] },
  { id: "ancient-hymns", title: "Ancient Hymns", ids: ["phos-hilaron", "sub-tuum", "aten-hymn", "psalm-103", "hermetic-thanks"] },
  { id: "historical-invocations", title: "Historical Invocations", ids: ["agathos-daimon", "mithras-liturgy", "prayer-paul-nhc", "hermetic-thanks"] },
  { id: "protective-formulas", title: "Protective Formulas", ids: ["ketef-hinnom", "11q11", "psalm-91", "numbers-6", "sub-tuum", "bod-30b", "ephesians-6"] },
  { id: "angelic-traditions", title: "Angelic Traditions", ids: ["isaiah-6", "tobit-4", "revelation-4", "enoch-1", "enoch-14", "enoch-2", "kaddish"] },
  { id: "ritual-texts", title: "Ritual Texts", ids: ["didache-8", "mithras-liturgy", "bod-125", "bod-30b", "kaddish", "jesus-prayer", "11q11"] },
  { id: "visions-revelations", title: "Visions and Revelations", ids: ["isaiah-6", "revelation-4", "revelation-21", "apocalypse-paul", "apocalypse-peter", "enoch-1", "enoch-14", "enoch-2"] },
];
export const inGroup = (e: Entry, group: string) => !!RECITATION_GROUPS.find((g) => g.id === group)?.ids.includes(e.id);

/** Archive categories. A source can appear under several. Categories with no source say so rather than being padded. */
export const ARCHIVE_CATEGORIES: { id: string; title: string; ids: string[]; empty?: string }[] = [
  { id: "biblical", title: "Biblical Texts", ids: ["revelation"] },
  { id: "apocrypha", title: "Apocrypha", ids: ["1-enoch", "2-enoch"] },
  { id: "early-christian", title: "Early Christian Literature", ids: ["apocalypse-peter-archive", "apocalypse-paul-archive", "nag-hammadi"] },
  { id: "jewish", title: "Ancient Jewish Literature", ids: ["jewish-literature", "1-enoch", "2-enoch"] },
  { id: "egyptian", title: "Egyptian Religious Texts", ids: ["book-of-the-dead"] },
  { id: "pgm", title: "Greek Magical Papyri", ids: ["pgm"] },
  { id: "manuscripts", title: "Ancient Religious Manuscripts", ids: ["pgm", "nag-hammadi", "book-of-the-dead", "jewish-literature"] },
  { id: "scholarship", title: "Scholarly Research", ids: [], empty: "Scholarship is cited inside each source and subject, and nothing is collected here yet. A dedicated shelf of studies and editions is planned." },
];

/** Deliverance pathways. The ten the design names. `starts` are real entries already in the library that speak to the theme; none is claimed to be a cure. */
export const DELIVERANCE_PATHS: { id: string; title: string; blurb: string; starts: string[] }[] = [
  { id: "addiction", title: "Addiction", blurb: "Compulsion that has outrun the will. A pathway that treats prayer as a companion to, never a substitute for, treatment and community.", starts: ["psalm-103", "philippians-4-6"] },
  { id: "temptation", title: "Temptation", blurb: "Facing the pull toward what you do not want to become.", starts: ["lords-prayer", "ephesians-6"] },
  { id: "fear", title: "Fear", blurb: "Psalms and letters written to people who were afraid.", starts: ["psalm-23", "psalm-91", "philippians-4-6"] },
  { id: "anger", title: "Anger", blurb: "What the wisdom tradition says about the quick temper and the soft answer.", starts: ["james-1-5", "proverbs-3-5"] },
  { id: "guilt-shame", title: "Guilt and Shame", blurb: "Confession, forgiveness and the difference between guilt and shame.", starts: ["psalm-103", "lords-prayer"] },
  { id: "bitterness", title: "Bitterness", blurb: "Forgiving, and the long road of letting go of a grievance.", starts: ["lords-prayer", "psalm-103"] },
  { id: "destructive-habits", title: "Destructive Habits", blurb: "Patterns that harm you or those near you, and the slow work of change.", starts: ["didache-8", "proverbs-3-5"] },
  { id: "spiritual-oppression", title: "Spiritual Oppression", blurb: "A sense of being under attack. Read first with care: heaviness is often medical or emotional, and a doctor or counsellor is a good first call.", starts: ["ephesians-6", "psalm-91"] },
  { id: "hopelessness", title: "Hopelessness", blurb: "Lament and hope. If you are in crisis, please contact a crisis line or a person near you now.", starts: ["psalm-23", "revelation-21"] },
  { id: "restoration", title: "Restoration", blurb: "Beginning again after loss, failure or a long dark season.", starts: ["psalm-23", "psalm-103", "revelation-21"] },
];
export const DELIVERANCE_STEPS = ["Understanding", "Scripture", "Preparation", "Prayer and Recitation", "Commitment", "Restoration", "Continued Journey"];

/** Invocation Chamber collections. `entries` and `archive` are what the library holds today. Collections are described only as far as we hold real material. */
export const CHAMBER: { id: string; title: string; blurb: string; entries: string[]; archive: string[]; note?: string }[] = [
  { id: "pgm", title: "Greek Magical Papyri", blurb: "Spells, hymns and invocations from Greco-Roman Egypt, written in Greek, Demotic and Coptic, many invoking Jewish and Egyptian names alongside Greek gods.", entries: ["mithras-liturgy", "agathos-daimon"], archive: ["pgm"], note: "Betz's standard translation is under copyright, so only short descriptions are shown, with citations to read it." },
  { id: "egyptian", title: "Egyptian texts", blurb: "Spells from the Book of the Dead and related funerary literature.", entries: ["bod-125", "bod-30b", "aten-hymn"], archive: ["book-of-the-dead"] },
  { id: "jewish", title: "Jewish angelic and revelatory traditions", blurb: "Throne visions, angelic hymns and protective texts of Second Temple and later Judaism.", entries: ["ketef-hinnom", "11q11", "enoch-1", "enoch-14", "kaddish", "shema"], archive: ["1-enoch", "jewish-literature"] },
  { id: "protective", title: "Protective formulas", blurb: "Blessings and psalms used as protection, from silver scrolls to early Christian prayers.", entries: ["ketef-hinnom", "11q11", "psalm-91", "sub-tuum", "numbers-6"], archive: [] },
  { id: "names", title: "Divine names", blurb: "How divine names were written, spoken and withheld in the ancient world.", entries: ["shema", "ketef-hinnom", "mithras-liturgy"], archive: ["pgm"], note: "The library does not reconstruct or invent names or formulas." },
  { id: "hymns", title: "Ancient hymns", blurb: "Hymns from Amarna Egypt, early Christian lamplight and Hermetic circles.", entries: ["aten-hymn", "phos-hilaron", "hermetic-thanks"], archive: [] },
];
