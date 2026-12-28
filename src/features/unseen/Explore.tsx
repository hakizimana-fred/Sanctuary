"use client";
import { ArrowLeft } from "lucide-react";
import { Search } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { parseRef } from "@shared/bible";
import { Passage } from "@/components/scripture/Passage";
import { call } from "@/lib/rpc";
import { useAsync } from "@/lib/useAsync";
import { ARCHIVE, archiveById } from "./content/archive";
import { CHAMBER, DELIVERANCE_PATHS, DELIVERANCE_STEPS } from "./content/categories";
import { EXPERIENCES } from "./content/experiences";
import { SECTIONS, SUBJECTS, TIER, subjectById } from "./content/subjects";
import { SCENES } from "./scenes";
import { Session } from "./Journey";
import { EntryCard } from "./Sections";
import { entryById, search } from "./search";
import type { Subject } from "./types";
import { ClaimBadge, Confidence } from "./ui";

type Go = (hash: string) => void;
const Back = ({ onClick, children }: { onClick: () => void; children: string }) => <button onClick={onClick} className="mb-4 inline-flex items-center gap-1 text-sm text-ivory/60 hover:text-gold"><ArrowLeft className="h-3.5 w-3.5" aria-hidden />{children}</button>;
const link = "text-left text-ivory/80 hover:text-gold";

/** A slow canvas banner reusing an experience's scene. Pauses when hidden and honours reduced-motion. */
export function SceneBanner({ scene, className = "" }: { scene: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current, draw = SCENES[scene];
    if (!cv || !draw) return;
    const c = cv.getContext("2d"); if (!c) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0, t0 = performance.now();
    const frame = (now: number) => {
      const w = (cv.width = cv.clientWidth), h = (cv.height = cv.clientHeight);
      draw(c, w, h, still ? 4 : (now - t0) / 1000);
      if (!still && !document.hidden) raf = requestAnimationFrame(frame);
    };
    frame(performance.now()); // paint once immediately; rAF may not run in a hidden tab
    const vis = () => { if (!document.hidden && !still) { cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); } };
    document.addEventListener("visibilitychange", vis);
    return () => { cancelAnimationFrame(raf); document.removeEventListener("visibilitychange", vis); };
  }, [scene]);
  return <canvas ref={ref} aria-hidden className={`block h-full w-full ${className}`} />;
}

function SubjectCard({ s, go }: { s: Subject; go: Go }) {
  return (
    <li><button onClick={() => go(`explore/${s.id}`)} className="group h-full w-full rounded-xl border border-line/10 bg-obsidian/30 p-4 text-left transition-colors hover:border-gold/40">
      <span className="meta block">{s.kicker}</span>
      <span className="mt-1 block font-serif text-2xl text-ivory group-hover:text-gold">{s.title}</span>
      <span className="mt-1 block text-sm leading-relaxed text-ivory/60">{s.summary.split(". ")[0]}.</span>
    </button></li>
  );
}

export function Explore({ id, go }: { id?: string; go: Go }) {
  const s = id ? subjectById(id) : undefined;
  if (s) return <SubjectView s={s} go={go} />;
  return (
    <div className="mx-auto max-w-4xl pb-12">
      <div className="relative h-44 overflow-hidden rounded-2xl border border-line/10"><SceneBanner scene="throne-room" /><div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-t from-obsidian/80 to-transparent text-center"><h1 className="font-serif text-5xl tracking-wide text-ivory">Explore</h1><p className="mt-1 font-serif italic text-parchment">Heavenly realms, celestial beings and visions, traced to their sources</p></div></div>
      <p className="mx-auto mt-4 max-w-2xl text-center text-xs text-ivory/55">Each subject separates what the Bible says, what other ancient texts say, and what later tradition added. A label on every layer shows which is which.</p>
      {SECTIONS.map((sec) => (
        <section key={sec.id} className="mt-10">
          <h2 className="font-serif text-3xl text-ivory">{sec.title}</h2>
          <p className="mb-3 text-sm text-ivory/55">{sec.blurb}</p>
          <ul className="grid gap-3 sm:grid-cols-2">{SUBJECTS.filter((x) => x.section === sec.id).map((x) => <SubjectCard key={x.id} s={x} go={go} />)}</ul>
        </section>
      ))}
    </div>
  );
}

function SubjectView({ s, go }: { s: Subject; go: Go }) {
  const sec = SECTIONS.find((x) => x.id === s.section);
  const rel = s.related;
  const scene = rel.experiences?.find((e) => SCENES[e]);
  return (
    <article className="mx-auto max-w-3xl pb-16">
      <Back onClick={() => go("explore")}>Explore</Back>
      {scene && <div className="mb-5 h-40 overflow-hidden rounded-xl border border-line/10"><SceneBanner scene={scene} /></div>}
      <p className="meta">{sec?.title} · {s.kicker}</p>
      <h1 className="mt-1 font-serif text-5xl text-ivory">{s.title}</h1>
      <p className="mt-3 text-base leading-relaxed text-ivory/80">{s.summary}</p>

      <h2 className="meta mt-8 mb-2">What the sources say</h2>
      <ol className="space-y-3">
        {s.layers.map((l, i) => {
          const t = TIER[l.tier]; const ok = l.ref && parseRef(l.ref);
          return (
            <li key={i} className="rounded-lg border border-line/10 bg-obsidian/30 p-4">
              <div className="flex flex-wrap items-center gap-2"><span title={t.help} className={`rounded-full border px-2 py-0.5 text-[11px] ${t.cls}`}>{t.label}</span><span className="text-xs text-ivory/50">{l.cite}</span></div>
              <p className="mt-2 text-sm leading-relaxed text-ivory/85">{l.text}</p>
              {ok && <div className="mt-3"><p className="meta mb-1">In your own translation</p><Passage refStr={l.ref!} /></div>}
            </li>
          );
        })}
      </ol>

      <h2 className="meta mt-8 mb-2">Context</h2>
      <p className="text-sm leading-relaxed text-ivory/80">{s.context}</p>

      <h2 className="meta mt-8 mb-2">Scholarly and religious notes</h2>
      <ul className="space-y-2">{s.notes.map((n, i) => <li key={i} className="flex items-start gap-2 text-sm text-ivory/80"><ClaimBadge kind={n.kind} /><span>{n.text}</span></li>)}</ul>
      {s.disputes?.map((d) => (
        <div key={d.question} className="mt-4 rounded-md border border-bronze/30 bg-charcoal/40 p-4"><p className="meta">Scholars disagree</p><p className="mt-1 font-serif text-lg text-ivory">{d.question}</p><ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ivory/75">{d.positions.map((p) => <li key={p}>{p}</li>)}</ul></div>
      ))}

      <h2 className="meta mt-8 mb-2">Sources</h2>
      <ul className="space-y-1 text-sm text-ivory/75">{s.sources.map((x) => <li key={x.cite}><span className="meta mr-2">{x.type}</span>{x.cite}</li>)}</ul>
      <p className="mt-2 text-xs text-ivory/45">Wording and references were prepared offline without checking an edition. Please verify a citation before quoting it publicly.</p>

      <h2 className="meta mt-8 mb-2">Connected</h2>
      <ul className="flex flex-wrap gap-2 text-sm">
        {rel.experiences?.map((id) => { const x = EXPERIENCES.find((e) => e.id === id); return x && <li key={id}><button onClick={() => go(`experiences/${id}`)} className={`rounded-full border border-line/15 px-3 py-1 ${link}`}>Experience: {x.title}</button></li>; })}
        {rel.entries?.map((id) => { const e = entryById(id); return e && <li key={id}><button onClick={() => go(`entry/${id}`)} className={`rounded-full border border-line/15 px-3 py-1 ${link}`}>Recitation: {e.title}</button></li>; })}
        {rel.archive?.map((id) => { const a = archiveById(id); return a && <li key={id}><button onClick={() => go(`archive/${id}`)} className={`rounded-full border border-line/15 px-3 py-1 ${link}`}>Archive: {a.title}</button></li>; })}
        {rel.subjects?.map((id) => { const x = subjectById(id); return x && <li key={id}><button onClick={() => go(`explore/${id}`)} className={`rounded-full border border-line/15 px-3 py-1 ${link}`}>{x.title}</button></li>; })}
      </ul>
    </article>
  );
}

export function Deliverance({ id, go }: { id?: string; go: Go }) {
  const p = DELIVERANCE_PATHS.find((x) => x.id === id);
  if (p) return <Session id={p.id} go={go} />;
  return (
    <div className="mx-auto max-w-3xl pb-16">
      <h1 className="font-serif text-5xl text-ivory">Deliverance</h1>
      <p className="mt-2 font-serif text-xl italic text-parchment">A Christian pathway toward restoration.</p>
      <div className="mt-5 rounded-lg border border-bronze/30 bg-charcoal/40 p-4 text-sm leading-relaxed text-ivory/75">
        <p>This is a place for prayer, scripture and reflection. It does not promise any outcome, and it does not replace a doctor, a counsellor, a pastor or addiction treatment. Difficulties of mind and body are not assumed to have a spiritual cause. If you are in danger or crisis, please contact emergency services or a crisis line now.</p>
      </div>
        <>
          <h2 className="meta mt-8 mb-2">Pathways</h2>
          <ul className="grid gap-3 sm:grid-cols-2">{DELIVERANCE_PATHS.map((x) => <li key={x.id}><button onClick={() => go(`deliverance/${x.id}`)} className="h-full w-full rounded-xl border border-line/10 bg-obsidian/30 p-4 text-left hover:border-gold/40"><span className="block font-serif text-2xl text-ivory">{x.title}</span><span className="mt-1 block text-sm text-ivory/60">{x.blurb}</span></button></li>)}</ul>
          <h2 className="meta mt-8 mb-2">Every pathway follows seven steps</h2>
          <ol className="grid gap-2 sm:grid-cols-2">{DELIVERANCE_STEPS.map((x, i) => <li key={x} className="rounded-lg border border-line/10 px-3 py-2 text-sm text-ivory/75"><span className="mr-2 font-mono text-xs text-bronze">{i + 1}</span>{x}</li>)}</ol>
          <p className="mt-3 text-xs text-ivory/55">Each pathway is a guided session with your own private progress and commitment, saved on this computer.</p>
          <p className="mt-6 text-xs text-ivory/55">Historical exorcism and spiritual-warfare teaching is education about what people believed and practised. It sits in <button onClick={() => go("explore/demons")} className="text-gold underline-offset-2 hover:underline">Explore</button>, kept separate from these pathways.</p>
        </>
    </div>
  );
}

export function Chamber({ id, go }: { id?: string; go: Go }) {
  const cur = CHAMBER.find((c) => c.id === id);
  if (cur) return <ChamberCollection c={cur} go={go} />;
  return (
    <div className="mx-auto max-w-4xl pb-16">
      <h1 className="font-serif text-5xl text-ivory">Invocation Chamber</h1>
      <p className="mt-2 max-w-2xl font-serif text-xl italic text-parchment">Historical invocations, studied as documents.</p>
      <div className="mt-5 rounded-lg border border-bronze/30 bg-charcoal/40 p-4 text-sm leading-relaxed text-ivory/75">These texts show what people in the ancient world wrote and believed. Nothing here claims that words summon or control any being, and no formula is invented or reconstructed. Other traditions&apos; material is shown for understanding and is not Christian teaching. Manuscript images are not included, because this app works offline and carries no image we cannot verify and license.</div>
      <ul className="mt-6 space-y-4">
        {CHAMBER.map((c) => (
          <li key={c.id} className="rounded-xl border border-line/10 bg-obsidian/30 p-5">
            <button onClick={() => go(`chamber/${c.id}`)} className="font-serif text-2xl text-ivory hover:text-gold">{c.title}</button>
            <p className="mt-1 text-sm text-ivory/65">{c.blurb}</p>
            {c.note && <p className="mt-1 text-xs text-ivory/50">{c.note}</p>}
            <div className="mt-3 flex flex-wrap gap-2 text-sm">
              {c.entries.map((id) => { const e = entryById(id); return e && <button key={id} onClick={() => go(`entry/${id}`)} className={`rounded-full border border-line/15 px-3 py-1 ${link}`}>{e.title}</button>; })}
              {c.archive.map((id) => { const a = archiveById(id); return a && <button key={id} onClick={() => go(`archive/${id}`)} className={`rounded-full border border-gold/30 px-3 py-1 ${link}`}>Archive: {a.title}</button>; })}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ChamberCollection({ c, go }: { c: (typeof CHAMBER)[number]; go: Go }) {
  return (
    <div className="mx-auto max-w-3xl pb-16">
      <Back onClick={() => go("chamber")}>Invocation Chamber</Back>
      <h1 className="font-serif text-5xl text-ivory">{c.title}</h1>
      <p className="mt-2 text-ivory/75">{c.blurb}</p>
      {c.note && <p className="mt-2 text-sm text-ivory/55">{c.note}</p>}
      <div className="mt-4 rounded-lg border border-bronze/30 bg-charcoal/40 p-3 text-xs leading-relaxed text-ivory/65">These are historical documents. Reciting or reading them is not shown as a way to summon or command any being, and other traditions&apos; texts are not Christian teaching.</div>
      <h2 className="meta mt-8 mb-2">Texts in this collection</h2>
      <ul className="space-y-3">
        {c.entries.map((id) => { const e = entryById(id); if (!e) return null; return (
          <li key={id} className="rounded-xl border border-line/10 bg-obsidian/30 p-4">
            <div className="flex flex-wrap items-center gap-2"><span className="meta">{e.tradition}</span><span className="text-xs text-ivory/45">{e.language}</span></div>
            <button onClick={() => go(`entry/${id}`)} className="mt-1 block font-serif text-2xl text-ivory hover:text-gold">{e.title}</button>
            <p className="text-xs text-ivory/50">{e.citation} · {e.period.split(/[;(]/)[0].trim()}</p>
            <p className="mt-2 text-sm leading-relaxed text-ivory/75"><span className="text-ivory/50">Purpose: </span>{e.purpose}</p>
            <p className="mt-1 text-sm leading-relaxed text-ivory/65"><span className="text-ivory/50">Context: </span>{e.context}</p>
            <p className="mt-1 text-xs text-ivory/50">{e.pronunciation.note}</p>
            <div className="mt-2 flex items-center gap-3"><Confidence level={e.confidence} /><span className="text-xs text-ivory/40">Original, transliteration, translation and sources on the full page</span></div>
          </li>
        ); })}
      </ul>
      {c.archive.length > 0 && <><h2 className="meta mt-8 mb-2">Archive sources</h2><ul className="space-y-2">{c.archive.map((id) => { const a = archiveById(id); return a && <li key={id}><button onClick={() => go(`archive/${id}`)} className="w-full rounded-lg border border-gold/20 px-4 py-3 text-left hover:border-gold/40"><span className="font-serif text-xl text-ivory">{a.title}</span><span className="block text-xs text-ivory/50">{a.period} · {a.languages}</span><span className="block text-xs text-ivory/45">Manuscripts: {a.manuscripts}</span></button></li>; })}</ul></>}
      <p className="mt-6 text-xs text-ivory/45">Digitised manuscript images are not shown, because the app is offline and carries no image that has not been verified and licensed.</p>
    </div>
  );
}

interface Visit { entryId: string; visits: number; lastAt: string }
const FEATURED = ["throne-room", "ezekiel", "watchers"];
const DOORS = [
  { id: "explore", title: "Explore", text: "Heavenly realms, angels, spirits and visions." },
  { id: "intentions", title: "Intentions", text: "Begin from what you are seeking." },
  { id: "deliverance", title: "Deliverance", text: "Christian pathways toward restoration." },
  { id: "recitations", title: "Recitations", text: "Sacred words with source, meaning and voice." },
  { id: "chamber", title: "Invocation Chamber", text: "Historical invocations, studied as documents." },
  { id: "archive", title: "Archive", text: "The ancient sources behind it all." },
];

export function Home({ go }: { go: Go }) {
  const { data } = useAsync(() => call<Visit[]>("unseen.visits"), []);
  const [q, setQ] = useState("");
  const hits = useMemo(() => search(q), [q]);
  const recent = (data ?? []).filter((v) => v.entryId.startsWith("exp-")).slice(0, 3);
  const done = new Set((data ?? []).filter((v) => v.entryId.startsWith("done-")).map((v) => v.entryId.slice(5)));
  return (
    <div className="mx-auto max-w-5xl pb-16">
      <header className="relative h-[22rem] overflow-hidden rounded-2xl border border-line/10">
        <SceneBanner scene="throne-room" />
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-t from-obsidian via-obsidian/40 to-transparent px-6 text-center">
          <p className="meta">Sanctuary</p>
          <h1 className="mt-2 font-serif text-6xl font-semibold tracking-[0.14em] text-ivory sm:text-7xl">THE UNSEEN</h1>
          <p className="mt-3 max-w-xl font-serif text-xl italic text-parchment">Explore the unseen. Understand its mysteries. Seek spiritual restoration.</p>
          <button onClick={() => go("experiences/throne-room")} className="mt-5 rounded-full border border-gold/50 px-5 py-2 text-sm tracking-wide text-gold hover:bg-gold/10">Enter the Throne Room</button>
        </div>
      </header>

      <div className="relative mx-auto mt-6 max-w-xl">
        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ivory/40" aria-hidden />
        <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search the library and archive" placeholder="Search texts, traditions, sources…  e.g. “protection”, “Enoch”, “Hebrew”" className="w-full rounded-full border border-line/20 bg-charcoal/70 py-2 pl-9 pr-4 text-sm placeholder:text-ivory/35" />
      </div>
      {q.trim().length > 1 ? (
        <div className="mx-auto mt-6 max-w-3xl"><p className="meta mb-3">{hits.length} result{hits.length === 1 ? "" : "s"}</p>
          <ul className="space-y-2">{hits.map((h) => h.type === "entry" ? <EntryCard key={h.entry.id} e={h.entry} go={go} /> : <li key={h.source.id}><button onClick={() => go(`archive/${h.source.id}`)} className="w-full rounded-lg border border-line/10 bg-obsidian/30 px-4 py-3 text-left hover:border-gold/30"><span className="meta">Archive source</span><span className="block font-serif text-xl text-ivory">{h.source.title}</span></button></li>)}</ul>
          {hits.length === 0 && <p className="text-sm text-ivory/55">Nothing matches. Try a tradition, a book or one word.</p>}
        </div>
      ) : (<>
      {recent.length > 0 && (
        <section className="mt-8"><h2 className="meta mb-2">Continue</h2>
          <ul className="flex flex-wrap gap-2">{recent.map((v) => { const id = v.entryId.slice(4); const x = EXPERIENCES.find((e) => e.id === id); return x && <li key={id}><button onClick={() => go(`experiences/${id}`)} className="rounded-full border border-line/15 px-4 py-1.5 text-sm text-ivory/80 hover:text-gold">{x.title}{done.has(id) ? " · completed" : ""}</button></li>; })}</ul>
        </section>
      )}

      <section className="mt-8"><h2 className="meta mb-3">Featured experiences</h2>
        <ul className="grid gap-3 sm:grid-cols-3">{FEATURED.map((id) => { const x = EXPERIENCES.find((e) => e.id === id)!; return (
          <li key={id}><button onClick={() => go(`experiences/${id}`)} className="group relative block h-48 w-full overflow-hidden rounded-xl border border-line/10 text-left hover:border-gold/40"><SceneBanner scene={id} /><span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-obsidian/95 to-transparent p-4"><span className="meta block">{x.source}</span><span className="block font-serif text-2xl text-ivory group-hover:text-gold">{x.title}</span></span></button></li>
        ); })}</ul>
        <button onClick={() => go("experiences")} className="mt-2 text-sm text-ivory/60 hover:text-gold">All {EXPERIENCES.length} experiences →</button>
      </section>

      <section className="mt-10"><h2 className="meta mb-3">Where to begin</h2>
        <ul className="grid gap-3 sm:grid-cols-3">{DOORS.map((d) => <li key={d.id}><button onClick={() => go(d.id)} className="h-full w-full rounded-xl border border-line/10 bg-obsidian/30 p-5 text-left transition-colors hover:border-gold/40"><span className="block font-serif text-2xl text-ivory">{d.title}</span><span className="mt-1 block text-sm text-ivory/60">{d.text}</span></button></li>)}</ul>
      </section>

      <section className="mt-10"><h2 className="meta mb-3">Angels and celestial beings</h2>
        <ul className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">{SUBJECTS.filter((x) => x.section === "angels").map((x) => <li key={x.id}><button onClick={() => go(`explore/${x.id}`)} className="w-full rounded-lg border border-line/10 px-3 py-3 text-left font-serif text-lg text-ivory hover:border-gold/40 hover:text-gold">{x.title}</button></li>)}</ul>
      </section>

      <section className="mt-10"><h2 className="meta mb-3">Featured manuscripts</h2>
        <ul className="grid gap-3 sm:grid-cols-3">{["1-enoch", "pgm", "book-of-the-dead"].map((id) => { const a = archiveById(id); return a && <li key={id}><button onClick={() => go(`archive/${id}`)} className="h-full w-full rounded-lg border border-line/10 bg-obsidian/30 p-4 text-left hover:border-gold/40"><span className="meta block">{a.period}</span><span className="block font-serif text-xl text-ivory">{a.title}</span><span className="mt-1 block text-xs text-ivory/55">{a.languages}</span></button></li>; })}</ul>
        <p className="mt-2 text-xs text-ivory/45">{ARCHIVE.length} sources described. Manuscript images are not included: this app works offline and shows only what it can verify.</p>
      </section>

      </>)}
      <p className="mt-10 text-center text-xs text-ivory/45">Every claim is labelled: primary source, scholarly interpretation, religious interpretation or speculation. Nothing here promises an outcome.</p>
    </div>
  );
}
