"use client";
import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { parseRef } from "@shared/bible";
import { Passage } from "@/components/scripture/Passage";
import { Button, ErrorNote, inputCls } from "@/components/ui";
import { VaultGuard } from "@/components/ui/VaultGuard";
import { call } from "@/lib/rpc";
import { useAsync } from "@/lib/useAsync";
import { ARCHIVE } from "./content/archive";
import { AskPanel } from "./AskPanel";
import { entryContext } from "./ask";
import { parallelsOf } from "./content/parallels";
import { intentionById } from "./intentions";
import { SyncText, type Pos } from "./SyncText";
import { entryById } from "./search";
import type { Segment } from "./types";
import type { Entry } from "./types";
import { BookmarkButton, COLLECTION_LABEL, ClaimBadge, Confidence, Narration, Tradition, narrationText } from "./ui";

/** The original with each phrase of the phrase-by-phrase table marked in place, so hovering either side lights the other. Phrases not found in order are simply not marked. */
function AnnotatedOriginal({ text, segments, active, setActive, rtl }: { text: string; segments?: Segment[]; active: number | null; setActive: (i: number | null) => void; rtl?: boolean }) {
  const parts: { t: string; seg: number | null }[] = []; let cur = 0;
  (segments ?? []).forEach((s, i) => { const at = text.indexOf(s.orig, cur); if (at < 0) return; if (at > cur) parts.push({ t: text.slice(cur, at), seg: null }); parts.push({ t: s.orig, seg: i }); cur = at + s.orig.length; });
  if (cur < text.length) parts.push({ t: text.slice(cur), seg: null });
  return <p dir={rtl ? "rtl" : "ltr"} lang={rtl ? "he" : "grc"} className={`manuscript-orig text-parchment ${rtl ? "text-right" : ""}`}>{parts.map((p, i) => p.seg === null ? <span key={i}>{p.t}</span> : (
    <span key={i} onMouseEnter={() => setActive(p.seg)} onMouseLeave={() => setActive(null)} className={`cursor-default rounded transition-colors ${active === p.seg ? "bg-gold/25 text-ivory" : "hover:bg-gold/10"}`}>{p.t}</span>))}</p>;
}

const H = ({ n, children }: { n: number; children: string }) => (
  <h2 className="mb-3 mt-10 flex items-baseline gap-3 font-serif text-2xl text-ivory"><span className="font-mono text-[11px] text-bronze">{String(n).padStart(2, "0")}</span>{children}</h2>
);

export function EntryView({ entry: e, go, back }: { entry: Entry; go: (hash: string) => void; back: () => void }) {
  useEffect(() => { void call("unseen.visit", { entryId: e.id }).catch(() => {}); }, [e.id]);
  const inArchive = ARCHIVE.filter((a) => a.entries.includes(e.id));
  const speech = narrationText(e);
  const bibleRef = e.scriptureRef && parseRef(e.scriptureRef) ? e.scriptureRef : null;
  const orig = e.original;
  const [pos, setPos] = useState<Pos>(null);
  const [seg, setSeg] = useState<number | null>(null);
  const links = parallelsOf(e.id).map((p) => ({ ...p, entry: entryById(p.id) })).filter((p) => p.entry);

  return (
    <article className="mx-auto max-w-3xl pb-16">
      <div className="flex items-center justify-between">
        <button onClick={back} className="inline-flex items-center gap-1 text-sm text-ivory/60 hover:text-gold"><ArrowLeft className="h-4 w-4" />Back</button>
        <BookmarkButton id={e.id} />
      </div>

      <header className="mt-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="meta">{COLLECTION_LABEL[e.collection]}</span>
          <Tradition collection={e.collection}>{e.tradition}</Tradition>
          <Confidence level={e.confidence} note={e.confidenceNote} />
        </div>
        <h1 className="mt-3 font-serif text-5xl font-semibold leading-tight tracking-tight text-ivory">{e.title}</h1>
        <p className="mt-2 text-sm text-ivory/60">{e.citation}</p>
        <div className="mt-3 flex flex-wrap gap-1.5">{e.intentions.map((i) => <button key={i} onClick={() => go(`intentions/${i}`)} className="rounded-full border border-line/15 px-2.5 py-0.5 text-[11px] text-ivory/60 hover:border-gold/40 hover:text-gold">{intentionById(i)?.title}</button>)}</div>
      </header>
      <hr className="unseen-rule my-8" />

      <H n={1}>Historical source</H>
      <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[9rem_1fr]">
        <dt className="meta">Period</dt><dd className="text-ivory/85">{e.period}</dd>
        <dt className="meta">Language</dt><dd className="text-ivory/85">{e.language}</dd>
        <dt className="meta">Tradition</dt><dd className="text-ivory/85">{e.tradition}</dd>
        <dt className="meta">Canonical status</dt><dd className="text-ivory/85">{e.canonicalStatus}</dd>
      </dl>
      {inArchive.length > 0 && <p className="mt-3 text-xs text-ivory/55">In the archive: {inArchive.map((a, i) => <span key={a.id}>{i > 0 && " · "}<button onClick={() => go(`archive/${a.id}`)} className="text-gold hover:underline">{a.title}</button></span>)}</p>}

      {(orig || e.translation || e.textNote) && <>
        <H n={2}>The words</H>
        {orig && (
          <div className="mb-5">
            <p className="meta mb-1">Original · {e.language.split(/[;(]/)[0].trim()}</p>
            <AnnotatedOriginal text={orig.text} segments={e.segments} active={seg} setActive={setSeg} rtl={orig.rtl} />
            {orig.note && <p className="mt-1 text-[11px] text-ivory/45">{orig.note}</p>}
          </div>
        )}
        {e.transliteration && <div className="mb-5"><p className="meta mb-1">Transliteration</p><p className="font-serif text-lg italic leading-relaxed text-ivory/80">{e.transliteration}</p></div>}
        {e.translation && (
          <div className="mb-5">
            <p className="meta mb-1">English</p>
            <SyncText text={e.translation.text} pos={pos} className="manuscript" />
            <p className="mt-1 text-[11px] text-ivory/45">{e.translation.source}</p>
          </div>
        )}
        {e.textNote && <p className="rounded-md border border-line/10 bg-charcoal/40 px-4 py-2 text-xs leading-relaxed text-ivory/60">{e.textNote}</p>}
        {bibleRef && <div className="mt-4"><p className="meta mb-1">In your own translation</p><Passage refStr={bibleRef} /></div>}
      </>}

      {speech && <><H n={3}>Listen</H><Narration text={speech} label={e.title} onPos={setPos} />
        <p className="mt-2 text-[11px] text-ivory/45">The highlighted word follows the narration. With the offline voice the timing is estimated from word length and may drift slightly; with the system voice it is exact.</p></>}

      <H n={4}>Pronunciation</H>
      <p className="mb-1 font-mono text-[10px] uppercase tracking-wider text-gold/80">{{ conventional: "Conventional", reconstructed: "Reconstructed, not certain", unknown: "Unknown", none: "Not applicable" }[e.pronunciation.kind]}</p>
      <p className="text-sm leading-relaxed text-ivory/75">{e.pronunciation.note}</p>

      {e.segments && e.segments.length > 0 && <>
        <H n={5}>Phrase by phrase</H>
        <ol className="space-y-px overflow-hidden rounded-lg border border-line/10">
          {e.segments.map((s, i) => (
            <li key={i} onMouseEnter={() => setSeg(i)} onMouseLeave={() => setSeg(null)} className={`grid gap-x-4 gap-y-1 px-4 py-3 transition-colors sm:grid-cols-[1.2fr_1fr_1.2fr] ${seg === i ? "bg-gold/10" : "bg-obsidian/30"}`}>
              <span lang={/[֐-׿]/.test(s.orig) ? "he" : "grc"} dir={/[֐-׿]/.test(s.orig) ? "rtl" : "ltr"} className="font-serif text-xl text-parchment">{s.orig}</span>
              <span className="text-sm italic text-ivory/60">{s.translit}</span>
              <span className="text-sm text-ivory/85">{s.gloss}</span>
            </li>
          ))}
        </ol>
        <p className="mt-2 text-[11px] text-ivory/45">Glosses are literal and show the shape of the original; they are not alternative translations.</p>
      </>}

      <H n={6}>Historical intention</H>
      <p className="text-ivory/85 leading-relaxed"><span className="meta mr-2">Purpose</span>{e.purpose}</p>
      <p className="mt-4 text-ivory/85 leading-relaxed"><span className="meta mr-2">Context</span>{e.context}</p>

      <H n={7}>Scholarly notes</H>
      <ul className="space-y-3">{e.notes.map((n, i) => <li key={i} className="flex gap-3"><ClaimBadge kind={n.kind} /><p className="text-sm leading-relaxed text-ivory/80">{n.text}</p></li>)}</ul>
      {e.disputes && e.disputes.map((d, i) => (
        <div key={i} className="mt-5 rounded-lg border border-gold/25 bg-gold/5 px-4 py-3">
          <p className="meta mb-1 !text-gold">Where sources disagree</p>
          <p className="font-serif text-lg text-ivory">{d.question}</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ivory/75">{d.positions.map((p, j) => <li key={j}>{p}</li>)}</ul>
        </div>
      ))}

      <H n={8}>References</H>
      <ul className="space-y-2 text-sm">
        {e.sources.map((s, i) => (
          <li key={i} className="flex gap-3"><span className="meta w-24 shrink-0 pt-0.5">{{ primary: "Primary", scholarship: "Scholarship", reference: "Reference" }[s.type]}</span><span className="text-ivory/80">{s.cite}{s.note && <span className="text-ivory/50"> · {s.note}</span>}</span></li>
        ))}
      </ul>
      <p className="mt-3 text-[11px] text-ivory/45"><span className="meta mr-2">Confidence</span>{e.confidenceNote}</p>

      {links.length > 0 && <>
        <H n={9}>Connections</H>
        <ul className="space-y-2">{links.map((l) => <li key={l.id} className="rounded-lg border border-line/10 bg-obsidian/30 px-4 py-3"><button onClick={() => go(`entry/${l.id}`)} className="font-serif text-lg text-gold hover:underline">{l.entry!.title}</button><span className="ml-2"><Tradition collection={l.entry!.collection}>{l.entry!.tradition}</Tradition></span><p className="mt-1 text-sm text-ivory/70">{l.why}</p></li>)}</ul>
      </>}

      <H n={10}>Reflection</H>
      <p className="manuscript !text-xl italic">{e.reflection}</p>
      <VaultGuard><ReflectionBox entryId={e.id} /></VaultGuard>

      <div className="mt-10">
        <AskPanel scopeKey={e.id} context={entryContext(e)} label={`${e.title}: this record and its ${e.sources.length} references`} suggestions={["Explain the original wording", "Where do scholars disagree?", "What did people at the time believe this would do?"]} />
      </div>

      <hr className="unseen-rule mt-12" />
      <p className="mt-4 text-xs leading-relaxed text-ivory/50">This is a historical record, not a promise. Reciting any text here does not guarantee wealth, healing, protection or access to the supernatural. Where a text reports what people believed, it is reporting belief, not verifying it.</p>
    </article>
  );
}

interface Refl { id: number; entryId: string | null; body: string; createdAt: string; updatedAt: string }

/** Private by design: stored only in the local database, sealed with the vault passphrase when the vault is on. */
export function ReflectionBox({ entryId }: { entryId: string | null }) {
  const { data, error, reload } = useAsync(() => call<Refl[]>("unseen.reflections", entryId ? { entryId } : {}), [entryId]);
  const [text, setText] = useState("");
  const [edit, setEdit] = useState<number | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const save = async () => { try { await call("unseen.reflection.save", { id: edit ?? undefined, entryId, body: text.trim() }); setText(""); setEdit(null); setErr(null); reload(); } catch (x) { setErr(x instanceof Error ? x.message : String(x)); } };
  return (
    <div className="mt-4">
      <textarea value={text} onChange={(ev) => setText(ev.target.value)} rows={4} placeholder="Your private reflection. It stays on this computer." aria-label="Reflection" className={inputCls} />
      <div className="mt-2 flex items-center gap-2">
        <Button variant="primary" disabled={!text.trim()} onClick={() => void save()}>{edit ? "Update reflection" : "Save reflection"}</Button>
        {edit && <Button variant="ghost" onClick={() => { setEdit(null); setText(""); }}>Cancel</Button>}
        <span className="text-[11px] text-ivory/45">Private. Never sent anywhere.</span>
      </div>
      <ErrorNote error={err ?? error} />
      <ul className="mt-4 space-y-3">
        {(data ?? []).map((r) => (
          <li key={r.id} className="rounded-lg border border-line/10 bg-obsidian/30 px-4 py-3">
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-ivory/85">{r.body}</p>
            <p className="mt-2 flex items-center gap-3 text-[11px] text-ivory/45">{r.createdAt.slice(0, 10)}
              <button onClick={() => { setEdit(r.id); setText(r.body); }} className="hover:text-gold">Edit</button>
              <button onClick={() => { void call("unseen.reflection.delete", { id: r.id }).then(reload); }} className="hover:text-red-300">Delete</button></p>
          </li>
        ))}
      </ul>
    </div>
  );
}

export { entryById };
