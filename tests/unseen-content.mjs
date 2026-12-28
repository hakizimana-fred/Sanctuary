// Integrity checks for THE UNSEEN content. Run: node tests/unseen-content.mjs
import { build } from "esbuild";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const dir = mkdtempSync(path.join(tmpdir(), "unseen-"));
const out = path.join(dir, "content.mjs");
await build({ entryPoints: ["src/features/unseen/search.ts"], bundle: true, format: "esm", outfile: out, logLevel: "silent" });
const { ENTRIES } = await import(pathToFileURL(out).href);
const { build: b2 } = { build };
const out2 = path.join(dir, "archive.mjs");
await b2({ entryPoints: ["src/features/unseen/content/archive.ts"], bundle: true, format: "esm", outfile: out2, logLevel: "silent" });
const { ARCHIVE } = await import(pathToFileURL(out2).href);
const { INTENTIONS } = await import(pathToFileURL((await b2({ entryPoints: ["src/features/unseen/intentions.ts"], bundle: true, format: "esm", outfile: path.join(dir, "i.mjs"), logLevel: "silent" }), path.join(dir, "i.mjs"))).href);

const errs = [];
const err = (m) => errs.push(m);
const ids = new Set();
const strip = (s) => s.replace(/[\s…]+/g, " ").trim();
for (const e of ENTRIES) {
  if (ids.has(e.id)) err(`duplicate entry id ${e.id}`); ids.add(e.id);
  if (!/^[a-z0-9-]+$/.test(e.id)) err(`${e.id}: id must match the unseen.* RPC pattern`);
  if (!e.sources.length) err(`${e.id}: no sources`);
  if (!e.sources.some((s) => s.type === "primary")) err(`${e.id}: no primary source`);
  if (!e.notes.length) err(`${e.id}: no notes`);
  if (!e.intentions.length) err(`${e.id}: no intentions`);
  for (const i of e.intentions) if ((i !== "deliverance" && !INTENTIONS.some((x) => x.id === i))) err(`${e.id}: unknown intention ${i}`);
  if (!e.translation && !e.textNote) err(`${e.id}: no translation and no textNote explaining why`);
  if (e.original && !e.pronunciation) err(`${e.id}: original without pronunciation note`);
  if (e.original && e.pronunciation.kind === "none") err(`${e.id}: original text but pronunciation 'none'`);
  if (e.segments) {
    if (!e.original) err(`${e.id}: segments without original`);
    for (const s of e.segments) if (e.original && !strip(e.original.text).includes(strip(s.orig))) {
      // Segments may come from verses the entry only translates (e.g. Isaiah 6:3 shown with 6:1-3); flag so a human can confirm.
      err(`${e.id}: segment not found in original text: ${s.orig}`);
    }
  }
  if (e.translation && !e.translation.source) err(`${e.id}: translation has no source`);
  if (e.confidence === "high" && e.disputes === undefined && /disputed|debated/i.test(e.period)) err(`${e.id}: period says disputed but no disputes listed`);
}
for (const a of ARCHIVE) {
  for (const id of a.entries) if (!ids.has(id)) err(`archive ${a.id}: unknown entry ${id}`);
  if (!a.translations.length) err(`archive ${a.id}: no translations listed`);
}
for (const need of ["Revelation", "1 Enoch", "2 Enoch", "Apocalypse of Peter", "Apocalypse of Paul", "Book of the Dead", "Greek Magical Papyri", "Nag Hammadi", "Jewish"]) if (!ARCHIVE.some((a) => a.title.includes(need))) err(`archive missing required collection: ${need}`);
for (const i of INTENTIONS) { const n = ENTRIES.filter((e) => e.intentions.includes(i.id)).length; if (n < 3) err(`intention ${i.id} has only ${n} entries`); }

const load = async (f, name) => { const o = path.join(dir, name + ".mjs"); await build({ entryPoints: [f], bundle: true, format: "esm", outfile: o, logLevel: "silent", external: ["@/*"] }); return import(pathToFileURL(o).href); };
const { ALL_LINKS } = await load("src/features/unseen/content/parallels.ts", "par");
const { IMMERSIVE } = await load("src/features/unseen/content/immersive.ts", "imm");
const { EXPERIENCES } = await load("src/features/unseen/content/experiences.ts", "exp");
const { SCENES } = await load("src/features/unseen/scenes.ts", "scn");
for (const [a, b, why] of ALL_LINKS) { if (!ids.has(a)) err(`parallel: unknown entry ${a}`); if (!ids.has(b)) err(`parallel: unknown entry ${b}`); if (a === b) err(`parallel: self link ${a}`); if (why.length < 30) err(`parallel ${a}/${b}: reason too thin`); }
for (const x of EXPERIENCES) {
  const im = IMMERSIVE.find((i) => i.id === x.id);
  if (!im) { err(`experience ${x.id}: no immersive definition`); continue; }
  if (!SCENES[x.id]) err(`experience ${x.id}: no scene`);
  if (x.sourceEntry && !ids.has(x.sourceEntry)) err(`experience ${x.id}: unknown entry ${x.sourceEntry}`);
  if (!im.frame.includes("artistic reconstruction")) err(`experience ${x.id}: missing artistic-reconstruction framing`);
  const hs = new Set();
  for (const h of im.hotspots) {
    if (hs.has(h.id)) err(`${x.id}: duplicate hotspot ${h.id}`); hs.add(h.id);
    if (h.x < 0 || h.x > 100 || h.y < 0 || h.y > 100) err(`${x.id}/${h.id}: position out of range`);
    if (!h.notes.length) err(`${x.id}/${h.id}: no notes`);
    if (!h.cite) err(`${x.id}/${h.id}: no citation`);
    if (h.text && !h.text.source) err(`${x.id}/${h.id}: quoted text without a source`);
    if (h.ref && !h.text) err(`${x.id}/${h.id}: ref without text`);
  }
}
const { SUBJECTS } = await load("src/features/unseen/content/subjects.ts", "sub");
const { RECITATION_GROUPS, ARCHIVE_CATEGORIES, DELIVERANCE_PATHS, CHAMBER } = await load("src/features/unseen/content/categories.ts", "cat");
const sids = new Set(SUBJECTS.map((x) => x.id)), aids = new Set(ARCHIVE.map((a) => a.id)), xids = new Set(EXPERIENCES.map((x) => x.id));
if (sids.size !== SUBJECTS.length) err("duplicate subject ids");
for (const x of SUBJECTS) {
  if (!x.layers.length) err(`subject ${x.id}: no layers`);
  if (!x.layers.some((l) => l.tier === "biblical" || l.tier === "noncanonical" || l.tier === "deuterocanonical")) err(`subject ${x.id}: no primary-text layer`);
  if (!x.sources.some((s) => s.type === "primary")) err(`subject ${x.id}: no primary source`);
  if (!x.notes.length) err(`subject ${x.id}: no notes`);
  for (const l of x.layers) if (!l.cite) err(`subject ${x.id}: layer without citation`);
  for (const i of x.related.entries ?? []) if (!ids.has(i)) err(`subject ${x.id}: unknown entry ${i}`);
  for (const i of x.related.archive ?? []) if (!aids.has(i)) err(`subject ${x.id}: unknown archive ${i}`);
  for (const i of x.related.experiences ?? []) if (!xids.has(i)) err(`subject ${x.id}: unknown experience ${i}`);
  for (const i of x.related.subjects ?? []) if (!sids.has(i)) err(`subject ${x.id}: unknown subject ${i}`);
}
for (const need of ["michael", "gabriel", "raphael", "seraphim", "cherubim", "watchers", "demons", "living-creatures", "nephilim", "throne-room", "new-jerusalem", "seven-heavens", "paradise", "ezekiel"]) if (!sids.has(need)) err(`missing subject ${need}`);
for (const g of RECITATION_GROUPS) for (const i of g.ids) if (!ids.has(i)) err(`group ${g.id}: unknown entry ${i}`);
for (const c of ARCHIVE_CATEGORIES) for (const i of c.ids) if (!aids.has(i)) err(`category ${c.id}: unknown source ${i}`);
for (const p of DELIVERANCE_PATHS) for (const i of p.starts) if (!ids.has(i)) err(`deliverance ${p.id}: unknown entry ${i}`);
for (const c of CHAMBER) { for (const i of c.entries) if (!ids.has(i)) err(`chamber ${c.id}: unknown entry ${i}`); for (const i of c.archive) if (!aids.has(i)) err(`chamber ${c.id}: unknown source ${i}`); }
const { SESSIONS } = await load("src/features/unseen/content/deliverance.ts", "ses");
for (const p of DELIVERANCE_PATHS) {
  const x = SESSIONS[p.id];
  if (!x) { err(`deliverance ${p.id}: no session`); continue; }
  for (const f of ["understanding", "prep", "prayer", "commit", "support"]) if (!x[f] || x[f].length < 40) err(`deliverance ${p.id}: ${f} missing or thin`);
  if (x.refs.length < 3) err(`deliverance ${p.id}: fewer than 3 scripture references`);
  if (x.restore.length < 3) err(`deliverance ${p.id}: fewer than 3 reflection prompts`);
  for (const r of x.refs) if (!/^(\d )?[A-Z][a-z]+ \d+:\d+/.test(r.ref)) err(`deliverance ${p.id}: odd reference ${r.ref}`);
  const all = JSON.stringify(x);
  if (/guarantee|will be healed|cure[sd]? |instantly|demon(s)? (is|are) (causing|behind)/i.test(all)) err(`deliverance ${p.id}: outcome-promising or causal wording`);
}
for (const p of ["addiction", "spiritual-oppression", "hopelessness"]) if (!/doctor|professional|counsel/i.test(SESSIONS[p].support)) err(`deliverance ${p}: support note lacks professional help`);
if (DELIVERANCE_PATHS.length !== 10) err("deliverance needs 10 pathways");
for (const need of ["watchers", "ezekiel"]) if (!xids.has(need)) err(`missing experience ${need}`);
console.log(`${ENTRIES.length} entries (${ENTRIES.filter((e) => e.collection === "christian").length} Christian, ${ENTRIES.filter((e) => e.collection === "comparative").length} comparative), ${ARCHIVE.length} archive sources, ${ALL_LINKS.length} parallels, ${IMMERSIVE.length} immersive scenes`);
if (errs.length) { console.error(errs.map((e) => "  ✗ " + e).join("\n")); process.exit(1); }
console.log("content checks passed");
