export interface BookInfo { id: number; name: string; osis: string; testament: "OT" | "NT"; chapters: number }

const RAW: [string, string, number][] = [
  ["Genesis","Gen",50],["Exodus","Exod",40],["Leviticus","Lev",27],["Numbers","Num",36],["Deuteronomy","Deut",34],
  ["Joshua","Josh",24],["Judges","Judg",21],["Ruth","Ruth",4],["1 Samuel","1Sam",31],["2 Samuel","2Sam",24],
  ["1 Kings","1Kgs",22],["2 Kings","2Kgs",25],["1 Chronicles","1Chr",29],["2 Chronicles","2Chr",36],["Ezra","Ezra",10],
  ["Nehemiah","Neh",13],["Esther","Esth",10],["Job","Job",42],["Psalms","Ps",150],["Proverbs","Prov",31],
  ["Ecclesiastes","Eccl",12],["Song of Solomon","Song",8],["Isaiah","Isa",66],["Jeremiah","Jer",52],["Lamentations","Lam",5],
  ["Ezekiel","Ezek",48],["Daniel","Dan",12],["Hosea","Hos",14],["Joel","Joel",3],["Amos","Amos",9],
  ["Obadiah","Obad",1],["Jonah","Jonah",4],["Micah","Mic",7],["Nahum","Nah",3],["Habakkuk","Hab",3],
  ["Zephaniah","Zeph",3],["Haggai","Hag",2],["Zechariah","Zech",14],["Malachi","Mal",4],
  ["Matthew","Matt",28],["Mark","Mark",16],["Luke","Luke",24],["John","John",21],["Acts","Acts",28],
  ["Romans","Rom",16],["1 Corinthians","1Cor",16],["2 Corinthians","2Cor",13],["Galatians","Gal",6],["Ephesians","Eph",6],
  ["Philippians","Phil",4],["Colossians","Col",4],["1 Thessalonians","1Thess",5],["2 Thessalonians","2Thess",3],
  ["1 Timothy","1Tim",6],["2 Timothy","2Tim",4],["Titus","Titus",3],["Philemon","Phlm",1],["Hebrews","Heb",13],
  ["James","Jas",5],["1 Peter","1Pet",5],["2 Peter","2Pet",3],["1 John","1John",5],["2 John","2John",1],
  ["3 John","3John",1],["Jude","Jude",1],["Revelation","Rev",22],
];

export const BOOKS: BookInfo[] = RAW.map(([name, osis, chapters], i) => ({
  id: i + 1, name, osis, chapters, testament: i < 39 ? "OT" : "NT",
}));

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const ALIASES = new Map<string, number>();
for (const b of BOOKS) { ALIASES.set(norm(b.name), b.id); ALIASES.set(norm(b.osis), b.id); }
const EXTRA: Record<string, number> = {
  gen: 1, exo: 2, ex: 2, le: 3, nu: 4, deu: 5, dt: 5, jos: 6, jdg: 7, rut: 8, "1sa": 9, "2sa": 10, "1ki": 11, "2ki": 12,
  "1ch": 13, "2ch": 14, ezr: 15, est: 17, psalm: 19, psa: 19, pss: 19, pro: 20, ecc: 21, qoh: 21, songofsongs: 22,
  sos: 22, sng: 22, canticles: 22, eze: 26, hosea: 28, joe: 29, amo: 30, oba: 31, jon: 32, nam: 34, zep: 36, zec: 38,
  mat: 40, mt: 40, mrk: 41, mar: 41, mk: 41, luk: 42, lk: 42, jhn: 43, joh: 43, jn: 43, act: 44, ro: 45, "1co": 46,
  "2co": 47, ga: 48, ep: 49, php: 50, pp: 50, co: 51, "1th": 52, "2th": 53, "1ti": 54, "2ti": 55, tit: 56, phm: 57,
  philem: 57, he: 58, jam: 59, jm: 59, "1pe": 60, "2pe": 61, "1jn": 62, "1jo": 62, "2jn": 63, "3jn": 64, jud: 65,
  revelation: 66, re: 66, apocalypse: 66,
};
for (const [k, v] of Object.entries(EXTRA)) if (!ALIASES.has(k)) ALIASES.set(k, v);
// "Judg"/"Jdg" -> Judges is covered above; "Jud" resolves to Jude by convention.

export function bookByName(name: string): BookInfo | undefined {
  const id = ALIASES.get(norm(name));
  return id ? BOOKS[id - 1] : undefined;
}

export interface Ref { book: number; chapter: number; vStart?: number; vEnd?: number }

/** Parses "John 3:16", "1 Cor 13:4-7", "Ps 23", "Gen.1.1" and "Rom 8:1-Rom 8:4" (same-chapter end). Returns null if not a reference. */
export function parseRef(input: string): Ref | null {
  const s = input.trim().replace(/[–—]/g, "-");
  const m = s.match(/^((?:[1-3]\s*)?[A-Za-z][A-Za-z .]*?)\.?\s*(\d+)(?:\s*[:.]\s*(\d+))?(?:\s*-\s*(?:(?:[1-3]\s*)?[A-Za-z][A-Za-z .]*?\.?\s*\d+\s*[:.]\s*)?(\d+))?$/);
  if (!m) return null;
  const book = bookByName(m[1]);
  if (!book) return null;
  const chapter = Number(m[2]);
  if (chapter < 1 || chapter > book.chapters) return null;
  if (m[3] === undefined) return { book: book.id, chapter };
  const vStart = Number(m[3]);
  const vEnd = m[4] !== undefined ? Number(m[4]) : undefined;
  return { book: book.id, chapter, vStart, vEnd: vEnd && vEnd >= vStart ? vEnd : undefined };
}

export function formatRef(r: Ref): string {
  const b = BOOKS[r.book - 1];
  if (r.vStart === undefined) return `${b.name} ${r.chapter}`;
  return `${b.name} ${r.chapter}:${r.vStart}${r.vEnd && r.vEnd !== r.vStart ? `-${r.vEnd}` : ""}`;
}

export interface Verse { translationId: number; book: number; chapter: number; verse: number; text: string }
export interface Translation { id: number; abbr: string; name: string; language: string; license: string; isSample: boolean; verseCount: number }
