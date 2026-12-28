"use client";
import { BookMarked, Library as LibraryIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Button, EmptyState, ErrorNote, GlassPanel, Spinner, inputCls } from "@/components/ui";
import { call, useEvent } from "@/lib/rpc";
import { useAsync } from "@/lib/useAsync";
import { useApp } from "@/stores/app";

export interface Doc { id: number; title: string; author: string | null; category: string; format: string; pages: number | null; chunks: number; embedded: number; lastChunk: number; bundled?: number; provenance?: string | null; license?: string | null; lastOpenedAt?: string | null }
export interface Hit { id: number; idx: number; docId: number; title: string; page: number | null; format: string; text: string; via: string }
export const loc = (h: { page: number | null; format: string }) => (h.page == null ? "" : h.format === "pdf" ? `p. ${h.page}` : `section ${h.page}`);

export function Documents({ open }: { open: (d: Doc, idx?: number) => void }) {
  const docs = useAsync(() => call<Doc[]>("library.list"), []);
  const cats = useAsync(() => call<string[]>("library.categories"), []);
  const [cat, setCat] = useState("Biblical Studies"); const [msg, setMsg] = useState<string | null>(null); const [err, setErr] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  const [q, setQ] = useState(""); const [hits, setHits] = useState<Hit[] | null>(null); const [filter, setFilter] = useState("");
  const [embed, setEmbed] = useState<string | null>(null);
  const pending = useApp((s) => s.libraryChunk);
  useEvent("library:embed", (e: { remaining?: number; error?: string }) => { setEmbed(e.error ? `Embedding paused: ${e.error}` : e.remaining ? `Indexing semantic vectors… ${e.remaining} chunks left` : null); docs.reload(); });
  useEffect(() => { if (pending && docs.data) { const d = docs.data.find((x) => x.id === pending.docId); if (d) { open(d, pending.idx); useApp.getState().set({ libraryChunk: null }); } } }, [pending, docs.data, open]);
  const importDocs = async () => {
    setBusy(true); setErr(null); setMsg(null);
    try { const r = await call<{ file: string; docId?: number; error?: string }[]>("library.import", { category: cat }); const bad = r.filter((x) => x.error); setMsg(r.length ? `${r.length - bad.length} imported` : null); if (bad.length) setErr(bad.map((b) => `${b.file}: ${b.error}`).join("\n")); docs.reload(); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
    setBusy(false);
  };
  const search = async (e: React.FormEvent) => { e.preventDefault(); if (q.trim()) setHits(await call<Hit[]>("library.search", { q })); };
  const shown = docs.data?.filter((d) => !filter || d.category === filter) ?? [];
  const recent = (docs.data ?? []).filter((d) => d.lastOpenedAt).sort((a, b) => String(b.lastOpenedAt).localeCompare(String(a.lastOpenedAt))).slice(0, 4);
  useEffect(() => { if (!docs.data || docs.data.length >= BUNDLED_COUNT) return; const t = setInterval(docs.reload, 4000); return () => clearInterval(t); }, [docs.data]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category for import" className={`${inputCls} !w-56`}>{cats.data?.map((c) => <option key={c}>{c}</option>)}</select>
        <Button variant="primary" disabled={busy} onClick={importDocs}>{busy ? "Importing…" : "Import EPUB / PDF / TXT / MD…"}</Button>
        {msg && <span className="text-xs text-gold">{msg}</span>}{embed && <span className="text-xs text-ivory/50">{embed}</span>}
        <span className="flex-1" /><select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter category" className={`${inputCls} !w-52`}><option value="">All categories</option>{cats.data?.map((c) => <option key={c}>{c}</option>)}</select>
      </div>
      <p className="text-xs text-ivory/45">Only import books you have the right to use. Documents are parsed locally; nothing is uploaded.</p>
      {err && <pre className="whitespace-pre-wrap text-xs"><ErrorNote error={err} /></pre>}<ErrorNote error={docs.error} />
      <form onSubmit={search} className="flex max-w-2xl gap-2"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search inside your library…" aria-label="Search library" className={inputCls} /><Button type="submit">Search</Button></form>
      {hits && <div className="max-w-3xl space-y-2"><p className="meta">{hits.length} passages</p>{hits.map((h) => <button key={h.id} onClick={() => { const d = docs.data?.find((x) => x.id === h.docId); if (d) open(d, h.idx); }} className="block w-full rounded-lg border border-line/10 p-3 text-left hover:bg-charcoal/60"><span className="font-mono text-[11px] text-gold">{h.title} {loc(h) && `· ${loc(h)}`} <span className="text-ivory/30">({h.via})</span></span><span className="mt-1 line-clamp-3 block text-sm text-ivory/75">{h.text}</span></button>)}</div>}
      {recent.length > 0 && !filter && <div><p className="meta mb-2">Continue reading</p><div className="flex flex-wrap gap-2">{recent.map((d) => <button key={d.id} onClick={() => open(d, d.lastChunk)} className="rounded border border-line/15 px-3 py-1.5 text-left text-xs hover:bg-charcoal/60"><span className="block font-serif text-sm">{d.title}</span><span className="font-mono text-[10px] text-ivory/40">{Math.round((d.lastChunk / Math.max(1, d.chunks)) * 100)}% read</span></button>)}</div></div>}
      {docs.loading && !docs.data ? <Spinner /> : shown.length === 0 ? <EmptyState icon={LibraryIcon} title={filter ? `Nothing in ${filter} yet` : "Preparing your library…"}>{filter ? "Import a book into this collection with the button above, or see the reference list below for suggestions." : "The bundled public-domain library is being indexed for offline search. This happens once, in the background; documents appear here as they finish."}</EmptyState> : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{shown.map((d) => (
          <GlassPanel key={d.id} className="p-4"><p className="meta">{d.category} · {d.format.toUpperCase()}{d.bundled ? " · bundled" : ""}</p><h3 className="mt-1 font-serif text-lg leading-tight">{d.title}</h3>{d.author && <p className="text-xs text-ivory/55">{d.author}</p>}{d.license && <p className="mt-1 text-[10px] text-ivory/35">{d.license}</p>}
            <p className="mt-2 font-mono text-[10px] text-ivory/40">{d.chunks} passages{d.embedded ? ` · ${Math.round((d.embedded / d.chunks) * 100)}% semantic index` : ""} · read {Math.round((d.lastChunk / Math.max(1, d.chunks)) * 100)}%</p>
            <div className="mt-3 flex gap-2"><Button onClick={() => open(d, d.lastChunk)}>Read</Button>{!d.bundled && <Button variant="danger" onClick={async () => { if (confirm(`Remove “${d.title}” from your library?`)) { await call("library.delete", { id: d.id }); docs.reload(); } }}>Remove</Button>}</div>{d.provenance && <p className="mt-2 truncate font-mono text-[10px] text-ivory/30" title={d.provenance}>Edition: {d.provenance}</p>}</GlassPanel>
        ))}</div>
      )}
      <Reference />
    </div>
  );
}

const BUNDLED_COUNT = 15;
/** Works that are in copyright, so cannot be bundled. Real bibliographic records only; import your own legitimately obtained copy. */
const REFERENCE: { title: string; author: string; pub: string; collection: string }[] = [
  { title: "Systematic Theology", author: "Wayne Grudem", pub: "Zondervan, 1994", collection: "Systematic Theology" },
  { title: "Christian Theology: An Introduction", author: "Alister E. McGrath", pub: "Wiley-Blackwell (multiple editions)", collection: "Systematic Theology" },
  { title: "Early Christian Doctrines", author: "J. N. D. Kelly", pub: "A&C Black / Continuum (5th ed. 2000)", collection: "Church History" },
  { title: "How to Read the Bible for All Its Worth", author: "Gordon D. Fee and Douglas Stuart", pub: "Zondervan (4th ed. 2014)", collection: "Biblical Studies" },
  { title: "How Africa Shaped the Christian Mind", author: "Thomas C. Oden", pub: "IVP Academic, 2007", collection: "Church History" },
  { title: "Celebration of Discipline", author: "Richard J. Foster", pub: "HarperSanFrancisco (20th anniv. ed. 1998)", collection: "Spiritual Formation" },
  { title: "God, Freedom, and Evil", author: "Alvin Plantinga", pub: "Eerdmans, 1977", collection: "Christian Philosophy" },
];
function Reference() {
  return (
    <GlassPanel className="p-4">
      <p className="meta mb-1">Reference list — in copyright, so not bundled</p>
      <p className="mb-3 text-xs text-ivory/50">These are the standard works the courses refer to. If you own a legitimately obtained EPUB, PDF or text copy, import it with the button above and it will be searchable offline like the bundled books.</p>
      <ul className="grid gap-x-8 gap-y-1 text-sm md:grid-cols-2">{REFERENCE.map((r) => <li key={r.title}><span className="font-serif">{r.title}</span> <span className="text-xs text-ivory/50">— {r.author}, {r.pub} · {r.collection}</span></li>)}</ul>
    </GlassPanel>
  );
}

export function DocReader({ doc, start, back }: { doc: Doc; start: number; back: () => void }) {
  const [off, setOff] = useState(Math.max(0, start - (start % 10)));
  const chunks = useAsync(() => call<{ id: number; idx: number; page: number | null; text: string }[]>("library.chunks", { docId: doc.id, offset: off, limit: 10 }), [doc.id, off]);
  const anns = useAsync(() => call<{ id: number; targetRef: string; kind: string; body: string | null }[]>("ann.list", { targetType: "chunk", prefix: `${doc.id}.` }), [doc.id]);
  useEffect(() => { void call("library.progress", { docId: doc.id, idx: off }); }, [doc.id, off]);
  const toggle = async (idx: number, kind: "bookmark" | "highlight") => { const ref = `${doc.id}.${idx}`; const ex = anns.data?.find((a) => a.targetRef === ref && a.kind === kind); if (ex) await call("ann.delete", { id: ex.id }); else await call("ann.set", { targetType: "chunk", targetRef: ref, kind, color: "#C6A56B" }); anns.reload(); };
  const [noting, setNoting] = useState<{ idx: number; text: string } | null>(null);
  const note = (idx: number) => setNoting({ idx, text: "" }); // window.prompt() is unavailable in Electron, so notes use an inline editor
  const [editing, setEditing] = useState<{ id: number; text: string } | null>(null);
  const saveEdit = async () => { if (editing?.text.trim()) { await call("ann.update", { id: editing.id, body: editing.text.trim() }); anns.reload(); } setEditing(null); };
  const saveNote = async () => { if (noting?.text.trim()) { await call("ann.set", { targetType: "chunk", targetRef: `${doc.id}.${noting.idx}`, kind: "note", body: noting.text.trim() }); anns.reload(); } setNoting(null); };
  return (
    <div className="max-w-3xl">
      <button onClick={back} className="mb-3 text-xs text-ivory/50 hover:text-gold">← Library</button>
      <h2 className="font-serif text-2xl">{doc.title}</h2>{doc.author && <p className="text-sm text-ivory/55">{doc.author}</p>}
      <ErrorNote error={chunks.error} />{chunks.loading && <Spinner />}
      <div className="mt-4 space-y-4">{chunks.data?.map((c) => { const a = anns.data?.filter((x) => x.targetRef === `${doc.id}.${c.idx}`) ?? []; return (
        <div key={c.id} className={`rounded-lg p-3 ${a.some((x) => x.kind === "highlight") ? "bg-gold/10" : ""}`}><p className="scripture whitespace-pre-wrap !text-base">{c.text}</p>
          <div className="mt-1 flex items-center gap-3 font-mono text-[10px] text-ivory/40"><span>{loc({ page: c.page, format: doc.format }) || `#${c.idx + 1}`}</span><button className="hover:text-gold" onClick={() => toggle(c.idx, "highlight")}>highlight</button><button className="hover:text-gold" onClick={() => toggle(c.idx, "bookmark")}>{a.some((x) => x.kind === "bookmark") ? "★ bookmarked" : "bookmark"}</button><button className="hover:text-gold" onClick={() => note(c.idx)}>note</button></div>
          {noting?.idx === c.idx && <div className="mt-2 flex gap-2"><input autoFocus value={noting.text} onChange={(e) => setNoting({ idx: c.idx, text: e.target.value })} onKeyDown={(e) => { if (e.key === "Enter") void saveNote(); if (e.key === "Escape") setNoting(null); }} placeholder="Write a note, press Enter to save" aria-label="Note" className={inputCls} /><Button onClick={() => void saveNote()}>Save</Button></div>}
          {a.filter((x) => x.kind === "note").map((x) => editing?.id === x.id ? <div key={x.id} className="mt-1 flex gap-2"><input autoFocus value={editing.text} onChange={(e) => setEditing({ id: x.id, text: e.target.value })} onKeyDown={(e) => { if (e.key === "Enter") void saveEdit(); if (e.key === "Escape") setEditing(null); }} aria-label="Edit note" className={inputCls} /><Button onClick={() => void saveEdit()}>Save</Button></div> : <p key={x.id} className="mt-1 border-l-2 border-bronze/50 pl-2 text-xs text-ivory/70">{x.body} <button className="text-ivory/30 hover:text-gold" aria-label="Edit note" onClick={() => setEditing({ id: x.id, text: x.body ?? "" })}>✎</button> <button className="text-ivory/30 hover:text-gold" aria-label="Delete note" onClick={async () => { await call("ann.delete", { id: x.id }); anns.reload(); }}>×</button></p>)}</div>); })}</div>
      <div className="mt-6 flex items-center gap-3"><Button disabled={off === 0} onClick={() => setOff(Math.max(0, off - 10))}>Previous</Button><span className="font-mono text-xs text-ivory/50">{off + 1}–{Math.min(doc.chunks, off + 10)} of {doc.chunks}</span><Button disabled={off + 10 >= doc.chunks} onClick={() => setOff(off + 10)}><BookMarked className="mr-1 inline h-3.5 w-3.5" />Next</Button></div>
    </div>
  );
}
