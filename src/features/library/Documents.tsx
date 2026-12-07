"use client";
import { BookMarked, Library as LibraryIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Button, EmptyState, ErrorNote, GlassPanel, Spinner, inputCls } from "@/components/ui";
import { call, useEvent } from "@/lib/rpc";
import { useAsync } from "@/lib/useAsync";
import { useApp } from "@/stores/app";

export interface Doc { id: number; title: string; author: string | null; category: string; format: string; pages: number | null; chunks: number; embedded: number; lastChunk: number }
export interface Hit { id: number; idx: number; docId: number; title: string; page: number | null; format: string; text: string; via: string }
export const loc = (h: { page: number | null; format: string }) => (h.page == null ? "" : h.format === "pdf" ? `p. ${h.page}` : `section ${h.page}`);

export function Documents({ open }: { open: (d: Doc, idx?: number) => void }) {
  const docs = useAsync(() => call<Doc[]>("library.list"), []);
  const cats = useAsync(() => call<string[]>("library.categories"), []);
  const [cat, setCat] = useState("Theological books"); const [msg, setMsg] = useState<string | null>(null); const [err, setErr] = useState<string | null>(null); const [busy, setBusy] = useState(false);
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
      {docs.loading && !docs.data ? <Spinner /> : shown.length === 0 ? <EmptyState icon={LibraryIcon} title="Your library is empty">Import commentaries, theology books, church history and more. They become searchable offline, and you can ask questions about them in the “Ask” tab.</EmptyState> : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{shown.map((d) => (
          <GlassPanel key={d.id} className="p-4"><p className="meta">{d.category} · {d.format.toUpperCase()}</p><h3 className="mt-1 font-serif text-lg leading-tight">{d.title}</h3>{d.author && <p className="text-xs text-ivory/55">{d.author}</p>}
            <p className="mt-2 font-mono text-[10px] text-ivory/40">{d.chunks} passages{d.embedded ? ` · ${Math.round((d.embedded / d.chunks) * 100)}% semantic index` : ""} · read {Math.round((d.lastChunk / Math.max(1, d.chunks)) * 100)}%</p>
            <div className="mt-3 flex gap-2"><Button onClick={() => open(d, d.lastChunk)}>Read</Button><Button variant="danger" onClick={async () => { if (confirm(`Remove “${d.title}” from your library?`)) { await call("library.delete", { id: d.id }); docs.reload(); } }}>Remove</Button></div></GlassPanel>
        ))}</div>
      )}
    </div>
  );
}

export function DocReader({ doc, start, back }: { doc: Doc; start: number; back: () => void }) {
  const [off, setOff] = useState(Math.max(0, start - (start % 10)));
  const chunks = useAsync(() => call<{ id: number; idx: number; page: number | null; text: string }[]>("library.chunks", { docId: doc.id, offset: off, limit: 10 }), [doc.id, off]);
  const anns = useAsync(() => call<{ id: number; targetRef: string; kind: string; body: string | null }[]>("ann.list", { targetType: "chunk", prefix: `${doc.id}.` }), [doc.id]);
  useEffect(() => { void call("library.progress", { docId: doc.id, idx: off }); }, [doc.id, off]);
  const toggle = async (idx: number, kind: "bookmark" | "highlight") => { const ref = `${doc.id}.${idx}`; const ex = anns.data?.find((a) => a.targetRef === ref && a.kind === kind); if (ex) await call("ann.delete", { id: ex.id }); else await call("ann.set", { targetType: "chunk", targetRef: ref, kind, color: "#C6A56B" }); anns.reload(); };
  const note = async (idx: number) => { const body = prompt("Note"); if (body) { await call("ann.set", { targetType: "chunk", targetRef: `${doc.id}.${idx}`, kind: "note", body }); anns.reload(); } };
  return (
    <div className="max-w-3xl">
      <button onClick={back} className="mb-3 text-xs text-ivory/50 hover:text-gold">← Library</button>
      <h2 className="font-serif text-2xl">{doc.title}</h2>{doc.author && <p className="text-sm text-ivory/55">{doc.author}</p>}
      <ErrorNote error={chunks.error} />{chunks.loading && <Spinner />}
      <div className="mt-4 space-y-4">{chunks.data?.map((c) => { const a = anns.data?.filter((x) => x.targetRef === `${doc.id}.${c.idx}`) ?? []; return (
        <div key={c.id} className={`rounded-lg p-3 ${a.some((x) => x.kind === "highlight") ? "bg-gold/10" : ""}`}><p className="scripture whitespace-pre-wrap !text-base">{c.text}</p>
          <div className="mt-1 flex items-center gap-3 font-mono text-[10px] text-ivory/40"><span>{loc({ page: c.page, format: doc.format }) || `#${c.idx + 1}`}</span><button className="hover:text-gold" onClick={() => toggle(c.idx, "highlight")}>highlight</button><button className="hover:text-gold" onClick={() => toggle(c.idx, "bookmark")}>{a.some((x) => x.kind === "bookmark") ? "★ bookmarked" : "bookmark"}</button><button className="hover:text-gold" onClick={() => note(c.idx)}>note</button></div>
          {a.filter((x) => x.kind === "note").map((x) => <p key={x.id} className="mt-1 border-l-2 border-bronze/50 pl-2 text-xs text-ivory/70">{x.body} <button className="text-ivory/30 hover:text-gold" onClick={async () => { await call("ann.delete", { id: x.id }); anns.reload(); }}>×</button></p>)}</div>); })}</div>
      <div className="mt-6 flex items-center gap-3"><Button disabled={off === 0} onClick={() => setOff(Math.max(0, off - 10))}>Previous</Button><span className="font-mono text-xs text-ivory/50">{off + 1}–{Math.min(doc.chunks, off + 10)} of {doc.chunks}</span><Button disabled={off + 10 >= doc.chunks} onClick={() => setOff(off + 10)}><BookMarked className="mr-1 inline h-3.5 w-3.5" />Next</Button></div>
    </div>
  );
}
