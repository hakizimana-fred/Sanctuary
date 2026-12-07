"use client";
import { useState } from "react";
import { BOOKS } from "@shared/bible";
import { Button, EmptyState, ErrorNote, Spinner, inputCls } from "@/components/ui";
import { call } from "@/lib/rpc";
import { useDefaultTranslation } from "@/stores/app";
import { Search } from "lucide-react";

interface Hit { book: number; chapter: number; verse: number; text: string; snippet: string }
const MODES = [["all", "All words"], ["phrase", "Exact phrase"], ["any", "Any word"], ["boolean", "Boolean (AND/OR/NOT)"], ["topic", "Topic (word stems)"], ["reference", "Reference"]] as const;

function Snippet({ s }: { s: string }) {
  return <>{s.split(/(\[\[.*?\]\])/g).map((p, i) => (p.startsWith("[[") ? <mark key={i}>{p.slice(2, -2)}</mark> : <span key={i}>{p}</span>))}</>;
}

export function SearchTab({ open }: { open: (b: number, c: number, v: number) => void }) {
  const t = useDefaultTranslation();
  const [q, setQ] = useState(""); const [mode, setMode] = useState<(typeof MODES)[number][0]>("all");
  const [testament, setTestament] = useState(""); const [book, setBook] = useState(0); const [chapter, setChapter] = useState("");
  const [res, setRes] = useState<Hit[] | null>(null); const [err, setErr] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  if (!t) return <EmptyState icon={Search} title="Nothing to search yet">Import a Bible translation first.</EmptyState>;
  const go = async (e: React.FormEvent) => {
    e.preventDefault(); if (!q.trim()) return;
    setBusy(true); setErr(null);
    try {
      const r = await call<{ verses: Hit[]; error: string | null }>("scripture.search", { q, mode, translationId: t.id, ...(book ? { book } : {}), ...(testament ? { testament } : {}), ...(chapter ? { chapter: Number(chapter) } : {}) });
      setRes(r.verses); setErr(r.error);
    } catch (x) { setErr(x instanceof Error ? x.message : String(x)); }
    setBusy(false);
  };
  return (
    <div className="max-w-3xl">
      <form onSubmit={go} className="space-y-3">
        <div className="flex gap-2"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={mode === "reference" ? "e.g. John 3:16-17" : mode === "boolean" ? 'e.g. light AND (darkness OR night) NOT sea' : "Search Scripture…"} aria-label="Search query" className={inputCls} /><Button type="submit" variant="primary" disabled={busy}>Search</Button></div>
        <div className="flex flex-wrap gap-2 text-xs">
          <select value={mode} onChange={(e) => setMode(e.target.value as typeof mode)} aria-label="Search mode" className={`${inputCls} !w-52`}>{MODES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          <select value={testament} onChange={(e) => { setTestament(e.target.value); setBook(0); }} aria-label="Testament" className={`${inputCls} !w-36`}><option value="">Both testaments</option><option value="OT">Old Testament</option><option value="NT">New Testament</option></select>
          <select value={book} onChange={(e) => setBook(Number(e.target.value))} aria-label="Book filter" className={`${inputCls} !w-44`}><option value={0}>All books</option>{BOOKS.filter((b) => !testament || b.testament === testament).map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select>
          <input value={chapter} onChange={(e) => setChapter(e.target.value.replace(/\D/g, ""))} placeholder="Chapter" aria-label="Chapter filter" className={`${inputCls} !w-24`} />
        </div>
      </form>
      <div className="mt-5 space-y-2">
        {busy && <Spinner />}
        <ErrorNote error={err} />
        {res && !busy && <p className="meta">{res.length} result{res.length === 1 ? "" : "s"} in {t.abbr}</p>}
        {res?.map((v) => (
          <button key={`${v.book}.${v.chapter}.${v.verse}`} onClick={() => open(v.book, v.chapter, v.verse)} className="block w-full rounded-lg border border-line/10 p-3 text-left hover:bg-charcoal/60">
            <span className="font-mono text-[11px] text-gold">{BOOKS[v.book - 1].name} {v.chapter}:{v.verse}</span>
            <span className="scripture mt-0.5 block text-base"><Snippet s={v.snippet} /></span>
          </button>
        ))}
        {res?.length === 0 && !err && <p className="text-sm text-ivory/55">No matches.</p>}
      </div>
    </div>
  );
}
