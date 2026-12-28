"use client";
import { ArrowLeft, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { ARCHIVE, archiveById } from "./content/archive";
import { ARCHIVE_CATEGORIES, RECITATION_GROUPS, inGroup } from "./content/categories";
import { EXPERIENCES } from "./content/experiences";
import { INTENTIONS, intentionById } from "./intentions";
import { ENTRIES, entriesFor, entryById, search } from "./search";
import type { ArchiveSource, CollectionId, Entry } from "./types";
import { BookmarkButton, COLLECTION_LABEL, ClaimBadge, Confidence, Tradition } from "./ui";

type Go = (hash: string) => void;

export function EntryCard({ e, go }: { e: Entry; go: Go }) {
  return (
    <li className="group flex items-start gap-3 rounded-lg border border-line/10 bg-obsidian/30 px-4 py-3 transition-colors hover:border-gold/30">
      <button onClick={() => go(`entry/${e.id}`)} className="min-w-0 flex-1 text-left">
        <span className="flex flex-wrap items-center gap-2"><Tradition collection={e.collection}>{e.tradition}</Tradition><Confidence level={e.confidence} /></span>
        <span className="mt-1.5 block font-serif text-xl text-ivory group-hover:text-gold">{e.title}</span>
        <span className="block text-xs text-ivory/50">{e.citation} · {e.period.split(/[;(]/)[0].trim()}</span>
      </button>
      <BookmarkButton id={e.id} />
    </li>
  );
}

function Group({ entries, go }: { entries: Entry[]; go: Go }) {
  return <>{(["christian", "comparative"] as CollectionId[]).map((c) => {
    const list = entries.filter((e) => e.collection === c);
    if (!list.length) return null;
    return (
      <section key={c} className="mt-8">
        <h2 className="meta mb-3">{COLLECTION_LABEL[c]}<span className="ml-2 text-ivory/35">{list.length}</span></h2>
        {c === "comparative" && <p className="mb-3 max-w-2xl text-xs text-ivory/55">These are historical documents of other traditions. They are shown so you can understand them, and are not Christian teaching.</p>}
        <ul className="space-y-2">{list.map((e) => <EntryCard key={e.id} e={e} go={go} />)}</ul>
      </section>
    );
  })}</>;
}

const Back = ({ onClick, children }: { onClick: () => void; children: string }) => <button onClick={onClick} className="mb-4 inline-flex items-center gap-1 text-sm text-ivory/60 hover:text-gold"><ArrowLeft className="h-4 w-4" />{children}</button>;

export function Intentions({ id, go }: { id?: string; go: Go }) {
  const cur = id ? intentionById(id) : undefined;
  if (!cur) return (
    <div className="mx-auto max-w-4xl">
      <h1 className="font-serif text-4xl text-ivory">Intention Library</h1>
      <p className="mt-2 max-w-2xl text-sm text-ivory/65">Choose what you are seeking. You will see what different traditions wrote and recited about it, each labelled with its tradition. These are records of what people asked for, not methods guaranteed to obtain it.</p>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2">
        {INTENTIONS.map((i) => { const n = entriesFor(i.id).length; return (
          <li key={i.id}><button onClick={() => go(`intentions/${i.id}`)} className="h-full w-full rounded-xl border border-line/10 bg-obsidian/30 p-4 text-left hover:border-gold/40">
            <span className="block font-serif text-2xl text-ivory">{i.title}</span>
            <span className="mt-1 block text-sm text-ivory/60">{i.blurb}</span>
            <span className="meta mt-2 block">{n} texts</span>
          </button></li>
        ); })}
      </ul>
    </div>
  );
  const list = entriesFor(cur.id);
  return (
    <div className="mx-auto max-w-3xl">
      <Back onClick={() => go("intentions")}>All intentions</Back>
      <h1 className="font-serif text-5xl text-ivory">{cur.title}</h1>
      <p className="mt-2 text-sm text-ivory/65">{cur.blurb}</p>
      <p className="mt-3 rounded-md border border-line/10 bg-charcoal/40 px-4 py-2 text-xs text-ivory/60">These texts record what ancient people asked for and believed. None of them is shown as a guarantee that reciting it will bring {cur.title.toLowerCase().includes("wealth") ? "wealth" : "this result"}.</p>
      <Group entries={list} go={go} />
    </div>
  );
}

export function Recitations({ go }: { go: Go }) {
  const [c, setC] = useState<"all" | CollectionId>("all");
  const [kind, setKind] = useState("all");
  const [grp, setGrp] = useState("all");
  const [q, setQ] = useState("");
  const kinds = useMemo(() => Array.from(new Set(ENTRIES.map((e) => e.kind))), []);
  const hits = useMemo(() => q.trim().length > 1 ? new Set(search(q).flatMap((h) => h.type === "entry" ? [h.entry.id] : [])) : null, [q]);
  const list = ENTRIES.filter((e) => (c === "all" || e.collection === c) && (kind === "all" || e.kind === kind) && (grp === "all" || inGroup(e, grp)) && (!hits || hits.has(e.id)));
  const chip = (on: boolean) => `rounded-full border px-3 py-1 text-xs ${on ? "border-gold/50 text-gold" : "border-line/15 text-ivory/60 hover:text-ivory"}`;
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-serif text-4xl text-ivory">Spoken Recitations</h1>
      <p className="mt-2 max-w-2xl text-sm text-ivory/65">Historically documented words, with their language, meaning, sources and the context in which they were used.</p>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search recitations…" aria-label="Search recitations" className="mt-4 w-full rounded-md border border-line/20 bg-charcoal/70 px-3 py-2 text-sm placeholder:text-ivory/35" />
      <div className="mt-3 flex flex-wrap gap-2">
        {([["all", "All"], ["christian", "Christian Exploration"], ["comparative", "Historical Comparative"]] as const).map(([id, l]) => <button key={id} onClick={() => setC(id)} className={chip(c === id)}>{l}</button>)}
        <span className="mx-1 w-px bg-line/15" />
        {["all", ...kinds].map((k) => <button key={k} onClick={() => setKind(k)} className={chip(kind === k)}>{k === "all" ? "Any type" : k.replace("-", " ")}</button>)}
      </div>
      <div className="mt-2 flex flex-wrap gap-2">{[{ id: "all", title: "All groups" }, ...RECITATION_GROUPS].map((g) => <button key={g.id} onClick={() => setGrp(g.id)} className={chip(grp === g.id)}>{g.title}</button>)}</div>
      <Group entries={list} go={go} />
      {list.length === 0 && <p className="mt-6 text-sm text-ivory/55">No recitations match.</p>}
    </div>
  );
}

function SourceCard({ a, go }: { a: ArchiveSource; go: Go }) {
  return (
    <li><button onClick={() => go(`archive/${a.id}`)} className="w-full rounded-xl border border-line/10 bg-obsidian/30 p-4 text-left hover:border-gold/40">
      <span className="flex flex-wrap items-center gap-2"><Tradition collection={a.collection}>{a.tradition}</Tradition><Confidence level={a.confidence} /></span>
      <span className="mt-1.5 block font-serif text-2xl text-ivory">{a.title}</span>
      <span className="block text-xs text-ivory/50">{a.period}</span>
      <span className="mt-1 block text-sm text-ivory/65">{a.summary.split(". ")[0]}.</span>
    </button></li>
  );
}

export function Archive({ id, go }: { id?: string; go: Go }) {
  const a = id ? archiveById(id) : undefined;
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  if (!a) {
    const catDef = ARCHIVE_CATEGORIES.find((c) => c.id === cat);
    const hits = q.trim().length > 1 ? new Set(search(q).flatMap((h) => h.type === "archive" ? [h.source.id] : [])) : null;
    const list = ARCHIVE.filter((s) => (!hits || hits.has(s.id)) && (!catDef || catDef.ids.includes(s.id)));
    return (
      <div className="mx-auto max-w-3xl">
        <h1 className="font-serif text-4xl text-ivory">Ancient Archive</h1>
        <p className="mt-2 max-w-2xl text-sm text-ivory/65">A research library of the texts behind the recitations: who wrote them, when, in what language, and what survives.</p>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search the archive…" aria-label="Search the archive" className="mt-4 w-full rounded-md border border-line/20 bg-charcoal/70 px-3 py-2 text-sm placeholder:text-ivory/35" />
        <div className="mt-3 flex flex-wrap gap-2">{[{ id: "all", title: "All" }, ...ARCHIVE_CATEGORIES].map((c) => <button key={c.id} onClick={() => setCat(c.id)} className={`rounded-full border px-3 py-1 text-xs ${cat === c.id ? "border-gold/50 text-gold" : "border-line/15 text-ivory/60 hover:text-ivory"}`}>{c.title}</button>)}</div>
        {catDef?.empty && list.length === 0 && <p className="mt-4 text-sm text-ivory/60">{catDef.empty}</p>}
        <ul className="mt-5 space-y-3">{list.map((s) => <SourceCard key={s.id} a={s} go={go} />)}</ul>
      </div>
    );
  }
  const related = a.entries.map((i) => entryById(i)).filter((e): e is Entry => !!e);
  const row = (k: string, v: string) => <><dt className="meta">{k}</dt><dd className="text-sm leading-relaxed text-ivory/85">{v}</dd></>;
  return (
    <article className="mx-auto max-w-3xl pb-16">
      <Back onClick={() => go("archive")}>Ancient Archive</Back>
      <div className="flex flex-wrap items-center gap-2"><span className="meta">{COLLECTION_LABEL[a.collection]}</span><Tradition collection={a.collection}>{a.tradition}</Tradition><Confidence level={a.confidence} /></div>
      <h1 className="mt-3 font-serif text-5xl text-ivory">{a.title}</h1>
      <p className="mt-3 text-ivory/80 leading-relaxed">{a.summary}</p>
      <hr className="unseen-rule my-8" />
      <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-[9rem_1fr]">
        {row("Historical period", a.period)}{row("Author", a.author)}{row("Origin", a.origin)}{row("Languages", a.languages)}{row("Manuscripts", a.manuscripts)}{row("Canonical status", a.canonical)}
      </dl>
      <h2 className="mb-3 mt-10 font-serif text-2xl">Scholarly commentary</h2>
      <ul className="space-y-3">{a.commentary.map((n, i) => <li key={i} className="flex gap-3"><ClaimBadge kind={n.kind} /><p className="text-sm leading-relaxed text-ivory/80">{n.text}</p></li>)}</ul>
      <h2 className="mb-3 mt-10 font-serif text-2xl">Available translations</h2>
      <ul className="space-y-2 text-sm">{a.translations.map((t, i) => <li key={i} className="flex gap-3"><span className={`meta w-28 shrink-0 pt-0.5 ${t.publicDomain ? "!text-gold" : ""}`}>{t.publicDomain ? "Public domain" : "Copyright"}</span><span className="text-ivory/80">{t.cite}{t.note && <span className="text-ivory/50"> · {t.note}</span>}</span></li>)}</ul>
      <h2 className="mb-1 mt-10 font-serif text-2xl">Digitised manuscripts and editions</h2>
      <p className="mb-3 text-xs text-ivory/50">Named so you can find them. Sanctuary is offline and does not open these for you.</p>
      <ul className="list-disc space-y-1 pl-5 text-sm text-ivory/80">{a.access.map((x, i) => <li key={i}>{x}</li>)}</ul>
      {related.length > 0 && <><h2 className="mb-3 mt-10 font-serif text-2xl">Related recitations</h2><ul className="space-y-2">{related.map((e) => <EntryCard key={e.id} e={e} go={go} />)}</ul></>}
      <h2 className="mb-3 mt-10 font-serif text-2xl">References</h2>
      <ul className="space-y-2 text-sm">{a.sources.map((s, i) => <li key={i} className="flex gap-3"><span className="meta w-24 shrink-0 pt-0.5">{s.type === "scholarship" ? "Scholarship" : s.type === "primary" ? "Primary" : "Reference"}</span><span className="text-ivory/80">{s.cite}</span></li>)}</ul>
    </article>
  );
}

export function Experiences({ go }: { go: Go }) {
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="font-serif text-4xl text-ivory">Enter the Experience</h1>
      <p className="mt-2 max-w-2xl text-sm text-ivory/65">Immersive reconstructions of ancient descriptions. Step into a scene, examine its objects one by one, hear the passage from where the object sits, and read what each is based on.</p>
      <p className="mt-3 max-w-2xl rounded-md border border-line/10 bg-charcoal/40 px-4 py-2 text-xs text-ivory/60">Each environment is an artistic reconstruction of a text, not a depiction of a literal place or of supernatural reality.</p>
      <ul className="mt-6 grid gap-4 md:grid-cols-2">
        {EXPERIENCES.map((x) => (
          <li key={x.id} className="rounded-xl border border-line/10 bg-obsidian/30 p-5">
            <p className="meta">{x.source}</p>
            <h2 className="mt-1 font-serif text-2xl text-ivory">{x.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-ivory/70">{x.grounding}</p>
            <ul className="mt-3 list-disc space-y-0.5 pl-5 text-xs text-ivory/60">{x.elements.map((el) => <li key={el}>{el}</li>)}</ul>
            <p className="mt-3 text-[11px] italic text-ivory/45">{x.caution}</p>
            <p className="mt-3 flex gap-4 text-xs"><button onClick={() => go(`experiences/${x.id}`)} className="rounded-md border border-gold/50 px-3 py-1 text-gold hover:bg-gold/10">Enter</button>{x.sourceEntry && <button onClick={() => go(`entry/${x.sourceEntry}`)} className="text-gold hover:underline">Read the source</button>}{x.archive && <button onClick={() => go(`archive/${x.archive}`)} className="text-gold hover:underline">In the archive</button>}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
