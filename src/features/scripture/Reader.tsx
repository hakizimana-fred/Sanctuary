"use client";
import { Bookmark, ChevronLeft, ChevronRight, Highlighter, NotebookPen, Check } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { BOOKS, formatRef, parseRef, type Verse } from "@shared/bible";
import { ChatPanel } from "@/components/ai/ChatPanel";
import { Button, EmptyState, ErrorNote, SplitView, Spinner, Tabs, inputCls } from "@/components/ui";
import { call } from "@/lib/rpc";
import { useAsync } from "@/lib/useAsync";
import { useApp, useDefaultTranslation } from "@/stores/app";
import { useSettings } from "@/stores/settings";
import { BookOpen } from "lucide-react";

interface Ann { id: number; targetRef: string; kind: "bookmark" | "highlight" | "note"; color: string | null; body: string | null }
interface Xref { ref: { book: number; chapter: number; vStart: number; vEnd: number }; verses: Verse[] }
const COLORS = ["#C6A56B", "#7FA38A", "#8E9BB5", "#B58A8A"];
const vkey = (b: number, c: number, v: number) => `${b}.${c}.${v}`;

export function Reader({ pos, setPos }: { pos: { book: number; chapter: number }; setPos: (p: { book: number; chapter: number }) => void }) {
  const t = useDefaultTranslation();
  const translations = useApp((s) => s.translations);
  const [parallelId, setParallelId] = useState(0);
  const [sel, setSel] = useState<number[]>([]);
  const [side, setSide] = useState<"ai" | "xref" | "marks">("ai");
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const setSetting = useSettings((s) => s.set);
  const intent = useApp((s) => s.scriptureRef);

  const chapter = useAsync(() => (t ? call<Verse[]>("scripture.chapter", { translationId: t.id, book: pos.book, chapter: pos.chapter }) : Promise.resolve([])), [t?.id, pos.book, pos.chapter]);
  const parallel = useAsync(() => (parallelId ? call<Verse[]>("scripture.chapter", { translationId: parallelId, book: pos.book, chapter: pos.chapter }) : Promise.resolve([])), [parallelId, pos.book, pos.chapter]);
  const anns = useAsync(() => call<Ann[]>("ann.list", { targetType: "verse", prefix: `${pos.book}.${pos.chapter}.` }), [pos.book, pos.chapter]);

  useEffect(() => {
    if (!intent) return;
    const r = parseRef(intent);
    if (r) { setPos({ book: r.book, chapter: r.chapter }); setSel(r.vStart ? Array.from({ length: (r.vEnd ?? r.vStart) - r.vStart + 1 }, (_, i) => r.vStart! + i) : []); }
    useApp.getState().set({ scriptureRef: null });
  }, [intent, setPos]);

  const verses = chapter.data ?? [];
  const book = BOOKS[pos.book - 1];
  const selected = useMemo(() => verses.filter((v) => sel.includes(v.verse)), [verses, sel]);
  const passageRef = selected.length ? formatRef({ book: pos.book, chapter: pos.chapter, vStart: selected[0].verse, vEnd: selected[selected.length - 1].verse }) : `${book.name} ${pos.chapter}`;
  const aiContext = `Passage (${t?.abbr}${t?.isSample ? ", dev sample text" : ""}) — ${passageRef}:\n` + (selected.length ? selected : verses).map((v) => `${v.verse}. ${v.text}`).join("\n")
    + `\n\nNote: Hebrew/Greek lexical data is not supplied here. Do not state original-language definitions as fact; if asked for a word study, explain the method and advise checking a lexicon.`;

  const step = (d: number) => {
    let { book: b, chapter: c } = pos; c += d;
    if (c < 1) { if (b === 1) return; b--; c = BOOKS[b - 1].chapters; }
    if (c > BOOKS[b - 1].chapters) { if (b === 66) return; b++; c = 1; }
    setPos({ book: b, chapter: c }); setSel([]);
  };
  const annFor = (v: number) => anns.data?.filter((a) => a.targetRef === vkey(pos.book, pos.chapter, v)) ?? [];
  const mark = async (kind: "bookmark" | "highlight", color?: string) => {
    const lone = selected.length ? selected : [];
    for (const v of lone) {
      const existing = annFor(v.verse).find((a) => a.kind === kind && (kind === "bookmark" || a.color === color));
      if (existing) await call("ann.delete", { id: existing.id });
      else await call("ann.set", { targetType: "verse", targetRef: vkey(pos.book, pos.chapter, v.verse), kind, color });
    }
    anns.reload();
  };
  const [editNote, setEditNote] = useState<{ id: number; body: string } | null>(null);
  const saveNote = async () => {
    if (!selected.length || !note.trim()) return;
    await call("ann.set", { targetType: "verse", targetRef: vkey(pos.book, pos.chapter, selected[0].verse), kind: "note", body: note.trim() });
    setNote(""); anns.reload();
  };
  const markRead = async () => { await call("history.mark", { book: pos.book, chapter: pos.chapter }); setMsg(`Recorded: ${book.name} ${pos.chapter}`); setTimeout(() => setMsg(null), 2500); };

  const xrefs = useAsync(() => (side === "xref" && t && selected.length === 1 ? call<Xref[]>("scripture.xrefs", { translationId: t.id, book: pos.book, chapter: pos.chapter, verse: selected[0].verse }) : Promise.resolve([])), [side, t?.id, pos.book, pos.chapter, sel.join(",")]);
  const quick = useCallback(() => ["Historical context", "Literary context", "Exegesis", "Theological interpretations", "Comparative interpretations", "Word study approach", "Application questions", "Academic analysis"].map((k) => `${k} of ${passageRef}`), [passageRef]);

  if (!t) return (
    <EmptyState icon={BookOpen} title="No Bible translation imported">
      <p>Import a translation file (.json, or .tsv with Book⇥chapter⇥verse⇥text lines and a <code className="font-mono text-xs">#license=</code> header). Only import texts you have the right to use.</p>
      <p className="mt-1">A tiny public-domain KJV excerpt for testing is in <code className="font-mono text-xs">resources/bible/SAMPLE-kjv-excerpt.tsv</code>.</p>
    </EmptyState>
  );

  return (
    <div className="flex h-[calc(100vh-13rem)] flex-col">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <select aria-label="Book" value={pos.book} onChange={(e) => { setPos({ book: Number(e.target.value), chapter: 1 }); setSel([]); }} className={`${inputCls} !w-44`}>
          <optgroup label="Old Testament">{BOOKS.filter((b) => b.testament === "OT").map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</optgroup>
          <optgroup label="New Testament">{BOOKS.filter((b) => b.testament === "NT").map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</optgroup>
        </select>
        <select aria-label="Chapter" value={pos.chapter} onChange={(e) => { setPos({ ...pos, chapter: Number(e.target.value) }); setSel([]); }} className={`${inputCls} !w-24`}>
          {Array.from({ length: book.chapters }, (_, i) => <option key={i + 1}>{i + 1}</option>)}
        </select>
        <Button variant="ghost" aria-label="Previous chapter" onClick={() => step(-1)}><ChevronLeft className="h-4 w-4" /></Button>
        <Button variant="ghost" aria-label="Next chapter" onClick={() => step(1)}><ChevronRight className="h-4 w-4" /></Button>
        <select aria-label="Translation" value={t.id} onChange={(e) => void setSetting("defaultTranslation", Number(e.target.value))} className={`${inputCls} !w-28`}>{translations.map((x) => <option key={x.id} value={x.id}>{x.abbr}</option>)}</select>
        {translations.length > 1 && <select aria-label="Parallel translation" value={parallelId} onChange={(e) => setParallelId(Number(e.target.value))} className={`${inputCls} !w-36`}><option value={0}>No parallel</option>{translations.filter((x) => x.id !== t.id).map((x) => <option key={x.id} value={x.id}>{x.abbr}</option>)}</select>}
        <Button onClick={markRead}><Check className="mr-1 inline h-3.5 w-3.5" />Mark read</Button>
        {msg && <span className="text-xs text-gold">{msg}</span>}
      </div>
      <ErrorNote error={chapter.error} onRetry={chapter.reload} />
      <SplitView id="scripture" left={
        chapter.loading ? <Spinner /> : verses.length === 0 ? <p className="text-sm text-ivory/55">{book.name} {pos.chapter} is not in {t.abbr}{t.isSample ? " (sample excerpt only contains a few chapters)" : ""}.</p> : (
          <article className="scripture max-w-2xl pb-10">
            <h2 className="mb-4 font-serif text-3xl">{book.name} {pos.chapter}</h2>
            {verses.map((v) => {
              const a = annFor(v.verse); const hl = a.find((x) => x.kind === "highlight"); const isSel = sel.includes(v.verse);
              const par = parallel.data?.find((p) => p.verse === v.verse);
              return (
                <p key={v.verse} className={`mb-1 cursor-pointer rounded px-1 ${isSel ? "bg-gold/15 ring-1 ring-gold/40" : "hover:bg-charcoal/50"}`} style={hl ? { background: `${hl.color}33` } : undefined}
                  onClick={() => setSel((s) => (s.includes(v.verse) ? s.filter((x) => x !== v.verse) : [...s, v.verse].sort((x, y) => x - y)))}>
                  <sup className="mr-1.5 font-mono text-[10px] text-bronze">{v.verse}</sup>{v.text}
                  {a.some((x) => x.kind === "bookmark") && <Bookmark className="ml-1 inline h-3 w-3 text-gold" aria-label="Bookmarked" />}
                  {a.some((x) => x.kind === "note") && <NotebookPen className="ml-1 inline h-3 w-3 text-bronze" aria-label="Has note" />}
                  {par && <span className="mt-0.5 block border-l border-line/20 pl-3 text-[0.85em] text-ivory/60">{par.text}</span>}
                </p>
              );
            })}
          </article>
        )
      } right={
        <div className="flex h-full flex-col">
          <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs">
            <span className="meta mr-1">{selected.length ? passageRef : "Select verses"}</span>
            <Button variant="ghost" disabled={!selected.length} onClick={() => void mark("bookmark")}><Bookmark className="h-3.5 w-3.5" /></Button>
            {COLORS.map((c) => <button key={c} disabled={!selected.length} aria-label={`Highlight ${c}`} onClick={() => void mark("highlight", c)} className="h-5 w-5 rounded-full border border-line/20 disabled:opacity-30" style={{ background: c }}><Highlighter className="mx-auto h-3 w-3 text-obsidian" /></button>)}
          </div>
          <Tabs tabs={[{ id: "ai", label: "AI analysis" }, { id: "xref", label: "Cross-refs" }, { id: "marks", label: "Notes" }]} value={side} onChange={setSide} />
          {side === "ai" && <ChatPanel key={`${pos.book}.${pos.chapter}`} scope="scripture" scopeKey={`${pos.book}.${pos.chapter}`} profile="companion" profiles={["companion", "scholar"]} context={aiContext} contextLabel={`${passageRef} (${t.abbr})`} quick={quick()}
            placeholder="Ask about this passage…" className="min-h-0 flex-1" />}
          {side === "xref" && (selected.length !== 1 ? <p className="text-sm text-ivory/55">Select a single verse to see cross-references.</p> : xrefs.loading ? <Spinner /> :
            (xrefs.data?.length ?? 0) === 0 ? (
              <EmptyState icon={BookOpen} title="No cross-references for this verse">
                <p>The bundled cross-reference set links the most-cited parallel passages; not every verse has any. Try a neighbouring verse, or search for a key word in the Search tab.</p>
              </EmptyState>
            ) : <div><p className="mb-2 text-[10px] text-ivory/35">Cross-references: OpenBible.info (CC-BY), compiled largely from the public-domain Treasury of Scripture Knowledge.</p><ul className="space-y-3">{xrefs.data!.map((x, i) => <li key={i} className="rounded-lg border border-line/10 p-3"><button className="font-mono text-[11px] text-gold" onClick={() => { setPos({ book: x.ref.book, chapter: x.ref.chapter }); setSel([x.ref.vStart]); }}>{formatRef(x.ref)}</button><p className="scripture mt-1 text-base">{x.verses.map((v) => v.text).join(" ") || <em className="text-xs text-ivory/40">not in this translation</em>}</p></li>)}</ul></div>)}
          {side === "marks" && (
            <div className="space-y-3">
              <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} placeholder={selected.length ? `Note on ${passageRef}…` : "Select a verse to attach a note"} className={inputCls} />
              <Button variant="primary" disabled={!selected.length || !note.trim()} onClick={saveNote}>Save note</Button>
              <ul className="space-y-2">{anns.data?.filter((a) => a.kind === "note").map((a) => <li key={a.id} className="rounded border border-line/10 p-2 text-sm"><span className="font-mono text-[10px] text-bronze">v{a.targetRef.split(".")[2]}</span> {editNote?.id === a.id ? (<><textarea autoFocus rows={3} value={editNote.body} onChange={(e) => setEditNote({ id: a.id, body: e.target.value })} className={`${inputCls} mt-1`} /><button className="mr-2 text-[10px] text-gold" onClick={async () => { if (editNote.body.trim()) await call("ann.update", { id: a.id, body: editNote.body.trim() }); setEditNote(null); anns.reload(); }}>save</button><button className="text-[10px] text-ivory/40 hover:text-gold" onClick={() => setEditNote(null)}>cancel</button></>) : (<>{a.body}<button className="ml-2 text-[10px] text-ivory/40 hover:text-gold" onClick={() => setEditNote({ id: a.id, body: a.body ?? "" })}>edit</button><button className="ml-2 text-[10px] text-ivory/40 hover:text-gold" onClick={async () => { await call("ann.delete", { id: a.id }); anns.reload(); }}>delete</button></>)}</li>)}</ul>
            </div>
          )}
        </div>
      } />
    </div>
  );
}
