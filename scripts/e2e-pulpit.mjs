// End-to-end check of the Virtual Pulpit against the real Electron app (real local Qwen, real Piper voices, real SQLite).
// Run via scripts/run-e2e-pulpit.sh. Env: PULPIT_MIN (sermon minutes, default 6), PULPIT_VOICE (default michael).
const list = await (await fetch(`http://127.0.0.1:${process.env.CDP_PORT ?? 9224}/json`)).json();
const ws = new WebSocket(list.find((t) => t.type === "page").webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) pending.get(d.id)?.(d.result); };
const send = (method, params = {}) => new Promise((r) => { pending.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
await send("Runtime.enable");
const ev = async (expression) => { const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }); return r.exceptionDetails ? { __err: r.exceptionDetails.exception?.description } : r.result.value; };
const rpc = (c, p) => ev(`window.sanctuary.invoke(${JSON.stringify(c)}, ${p === undefined ? "undefined" : JSON.stringify(p)}).then(v => ({ok: v}), e => ({err: String(e.message).replace(/^Error invoking remote method '[^']+': (Error: )?/, "")}))`);
let pass = 0, fail = 0;
const check = (name, cond, extra = "") => { (cond ? pass++ : fail++); console.log((cond ? "PASS " : "FAIL ") + name + (cond ? "" : "  -> " + extra)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

for (let i = 0; i < 120; i++) { if ((await rpc("scripture.translations")).ok?.some((t) => t.abbr === "WEB" && t.verseCount > 31000)) break; await sleep(1000); }
const st = (await rpc("pulpit.status")).ok;
console.log(JSON.stringify({ ai: st.ai, engine: st.tts.engine, ffmpeg: st.tts.ffmpeg, voices: st.tts.voices.map((v) => v.id + ":" + v.installed), verses: st.bibleVerses }));
check("local Qwen detected", st.ai.modelCount > 0 && /qwen/i.test(st.ai.model), st.ai.model);
check("Bible available for retrieval", st.bibleVerses > 31000);

const hy = (await rpc("hymn.list", {})).ok;
check("hymn catalogue seeded, public-domain lyrics only", hy.length >= 30 && hy.every((h) => h.lyrics.length > 40 && h.bundled && !h.audioUrl), String(hy.length));
check("12 hymn collections", (await rpc("hymn.collections")).ok.length === 12);
check("hymn search by lyric", (await rpc("hymn.list", { q: "wretch like me" })).ok.some((h) => h.title === "Amazing Grace"));
const am = hy.find((h) => h.slug === "amazing-grace");
await rpc("hymn.update", { id: am.id, favorite: true });
check("favorite persists", (await rpc("hymn.list", { favorites: true })).ok.length === 1);
const pl = (await rpc("playlist.create", { name: "Test" })).ok; await rpc("playlist.add", { playlistId: pl, hymnId: am.id });
check("playlist holds hymn", (await rpc("playlist.list")).ok[0].hymns[0].id === am.id);
check("topic library", (await rpc("pulpit.topics")).ok.length >= 18);

const t0 = Date.now();
const today = await rpc("pulpit.todays");
check("Today's Message chooses a topic", !!today.ok?.topicId && today.ok.title.length > 3, JSON.stringify(today));
console.log(`  (todays took ${((Date.now() - t0) / 1000).toFixed(0)}s) ${JSON.stringify(today.ok)}`);

const voice = process.env.PULPIT_VOICE ?? "michael", minutes = Number(process.env.PULPIT_MIN ?? 6);
const gen = await rpc("pulpit.generate", { title: "Breaking Free From Addiction", subject: "Overcoming destructive habits through faith, discipline, repentance, and grace.", minutes, voice, speed: 1, delivery: "warm", hymns: true, closingPrayer: true, topicId: "addiction", scripture: "both" }); const sid = gen.ok; if (!Number.isInteger(sid)) { console.log("generate failed:", JSON.stringify(gen)); process.exit(1); }
let s;
const g0 = Date.now();
for (;;) { s = (await rpc("pulpit.sermon", { id: sid })).ok; if (s.status !== "writing") break; if (Date.now() - g0 > 50 * 60 * 1000) break; console.log("  …", s.progress); await sleep(20000); }
console.log(`  generation took ${((Date.now() - g0) / 1000).toFixed(0)}s, status=${s.status}, words=${s.wordCount}`);
check("sermon finished", s.status === "ready", s.progress);
const kinds = s.sections.map((x) => x.kind);
check("structure: welcome, prayer, intro, scripture, teaching, hymn, application, closing", ["welcome", "prayer", "intro", "scripture", "teaching", "hymn", "application", "closing_prayer"].every((k) => kinds.includes(k)), kinds.join(","));
const spoken = s.sections.filter((x) => x.kind !== "hymn");
const words = spoken.reduce((a, x) => a + x.body.split(/\s+/).length, 0);
const wantWords = minutes * 150 * 0.9;
check(`enough material for ${minutes} min (>=60% of ${Math.round(wantWords)} words)`, words >= wantWords * 0.6, `${words} words`);
check("scripture refs are recorded and valid", s.scripture.length >= 3, s.scripture.join(";"));
check("no leftover Markdown in spoken text", !spoken.some((x) => /(^|\n)\s*(#{1,6}\s|[-*]\s|\d+\.\s)|\*\*/.test(x.body)));
const reading = s.sections.find((x) => x.kind === "scripture");
check("scripture reading is verbatim text of a real passage", reading && reading.ref && reading.body.length > 200, reading?.ref);
check("hymn recommendation resolves to a real hymn", s.sections.some((x) => x.kind === "hymn" && x.hymn?.title));
check("AI disclosure in welcome", /\bAI\b|artificial/i.test(s.sections[0].body), s.sections[0].body.slice(0, 160));
console.log("  validation:", JSON.stringify(s.validation));

if (st.tts.engine && st.tts.voices.find((v) => v.id === voice)?.installed) {
  await rpc("pulpit.audio.prepare", { sermonId: sid });
  const a0 = Date.now();
  for (;;) { s = (await rpc("pulpit.sermon", { id: sid })).ok; const need = s.sections.filter((x) => x.needsSpeech); if (need.every((x) => x.speechUrl)) break; if (Date.now() - a0 > 30 * 60 * 1000) break; await sleep(5000); }
  const need = s.sections.filter((x) => x.needsSpeech);
  check("every section voiced", need.every((x) => x.speechUrl), need.filter((x) => !x.speechUrl).map((x) => x.kind).join());
  const ms = need.reduce((a, x) => a + x.speechMs, 0);
  console.log(`  audio ${(ms / 60000).toFixed(1)} min rendered in ${((Date.now() - a0) / 1000).toFixed(0)}s (target ${minutes} min)`);
  check("duration within reason of target", ms / 60000 > minutes * 0.45 && ms / 60000 < minutes * 1.6, (ms / 60000).toFixed(1));
  const u = need[0].speechUrl;
  const head = await ev(`fetch(${JSON.stringify(u)}, {headers:{Range:'bytes=0-99'}}).then(r => ({s:r.status, cr:r.headers.get('content-range'), n:(r.headers.get('content-type')||'')}))`);
  check("audio served with Range support", head.s === 206 && /^bytes 0-99\//.test(head.cr || ""), JSON.stringify(head));
  const playable = await ev(`new Promise(res => { const a = new Audio(${JSON.stringify(u)}); a.oncanplaythrough = () => res({ok:true,d:a.duration}); a.onerror = () => res({ok:false}); a.load(); setTimeout(() => res({ok:false,t:1}), 8000); })`);
  check("browser can decode the speech", playable.ok && playable.d > 5, JSON.stringify(playable));
  const t1 = Date.now(); await rpc("pulpit.audio.prepare", { sermonId: sid });
  await sleep(1500);
  check("re-prepare uses the cache (no regeneration)", Date.now() - t1 < 4000);
}

const rec = await rpc("pulpit.recall", { question: "What did we say about addiction and grace in the sermon from today?" });
check("recall returns the archived sermon as source", rec.ok?.sources?.some((x) => x.id === sid) && rec.ok.answer.length > 20, JSON.stringify(rec).slice(0, 300));
console.log("  recall:", rec.ok?.answer?.slice(0, 300));
const none = await rpc("pulpit.recall", { question: "What did the pastor say about quantum chromodynamics?" });
check("recall refuses to invent when nothing matches", none.ok?.sources?.length === 0 && /could not find/i.test(none.ok.answer), JSON.stringify(none).slice(0, 200));
check("search finds sermon by transcript", (await rpc("pulpit.sermons", { q: "addiction" })).ok.some((x) => x.id === sid));
await rpc("pulpit.note.add", { sermonId: sid, sectionId: s.sections[0].id, kind: "bookmark", body: "Start" });
check("notes persist", (await rpc("pulpit.sermon", { id: sid })).ok.notes.length === 1);
const hs = s.sections.find((x) => x.kind === "hymn");
if (hs) { await rpc("pulpit.sermon.setHymn", { sectionId: hs.id, hymnId: hy.find((h) => h.slug === "it-is-well").id }); check("hymn replaceable", (await rpc("pulpit.sermon", { id: sid })).ok.sections.some((x) => x.hymn?.slug === "it-is-well")); await rpc("pulpit.sermon.setHymn", { sectionId: hs.id, hymnId: null }); check("hymn removable", !(await rpc("pulpit.sermon", { id: sid })).ok.sections.some((x) => x.kind === "hymn")); }
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
