// End-to-end smoke test against the real Electron app. Run via scripts/run-e2e.sh (needs a built app).
import fs from "node:fs";
const list = await (await fetch(`http://127.0.0.1:${process.env.CDP_PORT ?? 9223}/json`)).json();
const ws = new WebSocket(list.find((t) => t.type === "page").webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map(); const errors = [];
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) pending.get(d.id)?.(d.result); else if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text); else if (d.method === "Runtime.consoleAPICalled" && d.params.type === "error") errors.push("console.error: " + d.params.args.map((a) => a.value ?? a.description).join(" ")); };
const send = (method, params = {}) => new Promise((r) => { pending.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
await send("Runtime.enable"); await send("Page.enable");
const ev = async (expression) => { const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }); return r.exceptionDetails ? { __err: r.exceptionDetails.exception?.description } : r.result.value; };
const rpc = (c, p) => ev(`window.sanctuary.invoke(${JSON.stringify(c)}, ${(p === undefined ? "undefined" : JSON.stringify(p))}).then(v => ({ok: v}), e => ({err: String(e.message).replace(/^Error invoking remote method '[^']+': (Error: )?/, "")}))`);
let pass = 0, fail = 0;
const check = (name, cond, extra = "") => { (cond ? pass++ : fail++); console.log((cond ? "PASS " : "FAIL ") + name + (cond ? "" : "  -> " + extra)); };
const FX = process.env.FX_DIR, ROOT = process.cwd();

// Bundled content is installed on first launch (library, lexicon and cross-references finish a little after the window opens).
for (let i = 0; i < 90; i++) { const l = (await rpc("library.list")).ok; if (l && l.length >= 15 && (await rpc("scripture.xrefCount")).ok > 0 && (await rpc("lexicon.count")).ok > 0) break; await new Promise((r) => setTimeout(r, 1000)); }
const tree = (await rpc("academy.tree")).ok, allCourses = tree.flatMap((d) => d.courses);
check("all 75 curriculum courses imported (none empty)", allCourses.length === 75 && allCourses.every((c) => c.status === "imported"), JSON.stringify(allCourses.filter((c) => c.status !== "imported").map((c) => c.title)));
check("bundled full courses have lessons", allCourses.filter((c) => c.lessons > 0).length >= 20, String(allCourses.filter((c) => c.lessons > 0).length));
const intro = allCourses.find((c) => c.title === "Introduction to the Bible"), introC = (await rpc("academy.course", { id: intro.id })).ok;
check("intro course has lessons, quiz, cards, objectives", introC.lessons.length === 4 && introC.quizzes.length >= 1 && introC.totalCards >= 5 && introC.objectives.length >= 3 && !introC.isSample, JSON.stringify({ l: introC.lessons.length, q: introC.quizzes.length }));
const les = (await rpc("academy.lesson", { courseId: intro.id, idx: 0 })).ok; check("lesson opens with body, refs, sources", les.body.length > 1500 && les.refs.length >= 3 && /original synthesis/i.test(les.sources), les.title);
const libDocs = (await rpc("library.list")).ok; check("bundled library seeded with readable docs", libDocs.length >= 15 && libDocs.every((d) => d.bundled && d.chunks > 5 && d.license && d.provenance), libDocs.length + " docs");
check("library collections cover the five areas", ["Biblical Studies", "Systematic Theology", "Church History", "Christian Philosophy", "Spiritual Formation"].every((c) => libDocs.some((d) => d.category === c)));
const firstChunk = (await rpc("library.chunks", { docId: libDocs[0].id, offset: 0, limit: 2 })).ok; check("library chunk readable", firstChunk.length === 2 && firstChunk[0].text.length > 50);
check("library search finds Augustine", (await rpc("library.search", { q: "our heart is restless until it repose in thee" })).ok.some((h) => /Augustine/.test(h.title)));
check("lexicon seeded (Hebrew, Greek, Aramaic)", (await rpc("lexicon.count")).ok > 14000 && (await rpc("lexicon.search", { q: "H430" })).ok.some((e) => e.language === "hebrew") && (await rpc("lexicon.search", { q: "G26" })).ok.some((e) => e.language === "greek"));
check("cross-references seeded", (await rpc("scripture.xrefCount")).ok > 200000);
const webId = (await rpc("scripture.translations")).ok.find((t) => t.abbr === "WEB").id;
check("xrefs for John 3:16", (await rpc("scripture.xrefs", { translationId: webId, book: 43, chapter: 3, verse: 16 })).ok.length >= 3);
check("offline Scripture search 'Holy Spirit' (phrase)", (await rpc("scripture.search", { q: "Holy Spirit", mode: "phrase", translationId: webId })).ok.verses.length > 50);
check("heaven-room audio defaults on", (await ev("window.sanctuary.settings.getAll()")).heavenAudioOn === true);

check("import sample bible", (await rpc("e2e.importBible", { path: ROOT + "/resources/bible/SAMPLE-kjv-excerpt.tsv" })).ok > 0);
const tr = (await rpc("scripture.translations")).ok;
const web = tr.find((t) => t.abbr === "WEB"), smp = tr.find((t) => t.abbr === "KJV-S");
check("bundled WEB seeded complete and not sample", web && !web.isSample && web.verseCount > 31000, JSON.stringify(web));
check("translation flagged sample", smp && smp.isSample && smp.verseCount === 22, JSON.stringify(smp));
const SID = smp.id;
check("chapter John 3", (await rpc("scripture.chapter", { translationId: SID, book: 43, chapter: 3 })).ok.length === 2);
check("passage parse '1 Cor 10:13'", (await rpc("scripture.passage", { translationId: 1, ref: "1 Cor 10:13" })).ok.length === 1);
check("fts all-words", (await rpc("scripture.search", { q: "light darkness", mode: "all", translationId: 1 })).ok.verses.length >= 2);
check("fts phrase", (await rpc("scripture.search", { q: "shepherd", mode: "phrase", translationId: SID })).ok.verses.length === 1);
check("fts boolean NOT", (await rpc("scripture.search", { q: "light NOT darkness", mode: "boolean", translationId: 1 })).ok.verses.every((v) => !/darkness/i.test(v.text)));
check("fts boolean syntax error is handled", !!(await rpc("scripture.search", { q: "AND OR (", mode: "boolean", translationId: 1 })).ok.error);
check("fts testament filter", (await rpc("scripture.search", { q: "God", mode: "any", translationId: 1, testament: "OT" })).ok.verses.every((v) => v.book <= 39));
check("reference mode", (await rpc("scripture.search", { q: "Psalm 23:1-2", mode: "reference", translationId: 1 })).ok.verses.length === 2);
check("annotation set/list", (await rpc("ann.set", { targetType: "verse", targetRef: "43.3.16", kind: "bookmark" })).ok > 0 && (await rpc("ann.list", { targetType: "verse", prefix: "43.3." })).ok.length === 1);
const plan = await rpc("plan.create", { template: "gospels-30" }); check("reading plan", (await rpc("plan.list")).ok[0].days.length === 30);
check("unknown channel rejected", !!(await rpc("nope.nothing")).err);
check("zod rejects bad input", !!(await rpc("scripture.chapter", { translationId: "x" })).err);

check("curriculum seeded", (await rpc("academy.tree")).ok.length === 8);
const cid = (await rpc("e2e.importCourse", { path: ROOT + "/resources/courses/SAMPLE-introduction-to-the-bible.json" })).ok; check("course import", cid > 0);
const course = (await rpc("academy.course", { id: cid })).ok; check("course has lessons/quiz/cards", course.lessons.length === 2 && course.quizzes.length === 1 && course.totalCards === 2 && course.isSample === 1);
await rpc("academy.completeLesson", { courseId: cid, idx: 0, done: true }); check("lesson progress", (await rpc("academy.recent")).ok[0].completed === 1);
const cards = (await rpc("flashcards.due", { courseId: cid })).ok; await rpc("flashcards.review", { id: cards[0].id, grade: 2 }); check("flashcard SR schedules out", (await rpc("flashcards.due", { courseId: cid })).ok.length === 1);
check("quiz get+submit", (await rpc("quiz.get", { id: course.quizzes[0].id })).ok.questions.length === 2 && !(await rpc("quiz.submit", { quizId: course.quizzes[0].id, score: 1, total: 2 })).err);

// vault + sealed storage
check("vault initially off", (await rpc("vault.status")).ok.enabled === false);
await rpc("goal.create", { name: "Plain goal", category: "Anger", why: "plain" });
check("vault short passphrase rejected", !!(await rpc("vault.setup", { passphrase: "short" })).err);
check("vault setup", (await rpc("vault.setup", { passphrase: "correct horse battery" })).ok.locked === false);
await rpc("journal.save", { date: "2026-12-07", kind: "daily", title: "T", body: "secret words", tags: ["a"] });
check("goal sealed after setup, readable unlocked", (await rpc("goal.list")).ok.some((g) => g.name === "Plain goal"));
await rpc("vault.lock");
check("locked -> VAULT_LOCKED on goals", (await rpc("goal.list")).err === "VAULT_LOCKED");
check("locked -> VAULT_LOCKED on journal", (await rpc("journal.list", {})).err === "VAULT_LOCKED");
check("wrong passphrase rejected", (await rpc("vault.unlock", { passphrase: "nope nope nope" })).err === "Incorrect passphrase");
check("unlock", (await rpc("vault.unlock", { passphrase: "correct horse battery" })).ok.locked === false);
check("journal search in memory", (await rpc("journal.list", { q: "SECRET" })).ok.length === 1);
await rpc("urge.save", { goalId: null, intensityStart: 8, intensityEnd: 3, identified: "Lonely", actionTaken: "walk", reflection: "ok", contacted: true });
await rpc("trigger.add", { goalId: null, situation: "late night", emotion: "Lonely", trigger: "phone", intensity: 7, response: "", outcome: "", reflection: "" });
const ov = (await rpc("recovery.overview")).ok; check("recovery overview counts", ov.totals.urges === 1 && ov.topEmotions[0][0] === "lonely" && ov.totals.contacted === 1);
await rpc("prayer.save", { category: "Gratitude", title: "Thanks", body: "Thank you", aiGenerated: true }); check("prayer AI flag persisted", (await rpc("prayer.list")).ok[0].aiGenerated === true);
await rpc("session.save", { kind: "silent", minutes: 5 }); await rpc("practice.log", { kind: "charity", minutes: 0 });
const ps = (await rpc("practice.summary", { weeks: 4 })).ok; check("practice log auto + manual", ps.thisWeek.some((r) => r.kind === "contemplation") && ps.thisWeek.some((r) => r.kind === "charity") && ps.thisWeek.some((r) => r.kind === "recovery"));

// notes
const nid = (await rpc("note.save", { title: "Grace", body: "See [[Atonement]] and John 3:16", tags: ["x"], collectionId: null })).ok;
await rpc("note.save", { title: "Atonement", body: "Links [[Grace]]", tags: [], collectionId: null });
check("note FTS (stemmed)", (await rpc("note.list", { q: "atone" })).ok.length === 2);
check("note backlinks", (await rpc("note.get", { id: nid })).ok.backlinks.length === 1);
check("global search", (await rpc("search.global", { q: "light" })).ok.some((r) => r.kind === "Scripture"));

// library
for (const f of ["test.epub", "test.pdf", "test.md"]) { const r = await rpc("e2e.importLibrary", { path: FX + "/" + f }); check("library import " + f, r.ok > 0, JSON.stringify(r)); }
const docs = (await rpc("library.list")).ok.filter((d) => !d.bundled); check("library docs listed w/ pages", docs.length === 3 && docs.find((d) => d.format === "pdf")?.pages === 1 && docs.find((d) => d.format === "epub")?.title === "Test Epub on Grace");
const hits = (await rpc("library.retrieve", { q: "Pelagius free will", k: 3 })).ok; check("library retrieval keyword", hits[0]?.title === "Test Epub on Grace" && hits[0].via.includes("keyword"), JSON.stringify(hits[0]));
check("library pdf page citation", (await rpc("library.retrieve", { q: "resurrection judgment", k: 3 })).ok[0]?.page === 1);

// AI: works with whatever local runtime exists, and must fail gracefully (never crash) if none does
const ai = (await rpc("ai.status")).ok; check("ai.status reports backend and models", ["ollama", "llamacpp"].includes(ai.backend) && Array.isArray(ai.recommended) && Array.isArray(ai.models), JSON.stringify(ai).slice(0, 200));
const conv = (await rpc("ai.conversation", { scope: "discernment", scopeKey: null, profile: "discernment" })).ok;
const evErr = await ev(`new Promise(res => { const off = window.sanctuary.onEvent((n, d) => { if (n === 'ai:stream') { off(); res(d); } }); window.sanctuary.invoke('ai.send', { requestId: 'r1', conversationId: ${conv.id}, text: 'hello', profile: 'discernment' }); })`);
check("ai.send yields a well-formed stream event", ["token", "error"].includes(evErr.type) && (evErr.type === "token" ? typeof evErr.token === "string" : !!evErr.error), JSON.stringify(evErr));
check("ai.diagnostic returns steps", (await rpc("ai.diagnostic")).ok.some((s) => s.name === "Runtime reachable"));
check("endpoint must be loopback", !!(await ev("window.sanctuary.settings.set('aiEndpoint','http://example.com').then(()=>'ok',()=>'rejected')")).__err || (await ev("window.sanctuary.settings.set('aiEndpoint','http://example.com').then(()=>'ok',()=>'rejected')")) === "rejected");

// every page renders without runtime errors
for (const r of ["/", "/academy/", "/scripture/", "/observatory/", "/inner-sanctum/", "/prayer/", "/discernment/", "/heaven-room/", "/library/", "/notebook/", "/ai-engine/", "/settings/"]) {
  errors.length = 0;
  await send("Page.navigate", { url: "app://sanctuary" + r }); await new Promise((x) => setTimeout(x, 1800));
  const text = await ev("document.body.innerText.length");
  check("page " + r + " renders", text > 100 && errors.length === 0, errors.join(" | ") + " len=" + text);
}
await send("Page.navigate", { url: "app://sanctuary/scripture/" }); await new Promise((x) => setTimeout(x, 1500));
const shot = await send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync((process.env.SHOT ?? "/dev/null"), Buffer.from(shot.data, "base64"));
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
