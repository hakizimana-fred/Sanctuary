"use client";
import { NotebookPen, Plus } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { parseRef, type Verse } from "@shared/bible";
import { Passage } from "@/components/scripture/Passage";
import { Button, EmptyState, ErrorNote, Markdown, PageHeader, SplitView, inputCls } from "@/components/ui";
import { exportHtml } from "@/lib/markdown";
import { call } from "@/lib/rpc";
import { useAsync } from "@/lib/useAsync";
import { useApp, useDefaultTranslation } from "@/stores/app";

interface Summary { id: number; title: string; preview: string; tags: string[]; collectionId: number | null; updatedAt: string }
interface Note extends Summary { body: string; backlinks: { id: number; title: string }[] }
interface Cit { id: number; key: string; author: string | null; title: string; year: string | null; publisher: string | null; pages: string | null }
const REF_RE = /\b(?:[1-3]\s?)?[A-Z][a-z]+\.?(?:\s(?:of\s)?[A-Z][a-z]+)?\s\d{1,3}:\d{1,3}(?:[-–]\d{1,3})?/g;

export default function Notebook() {
  const [q, setQ] = useState(""); const [tag, setTag] = useState(""); const [col, setCol] = useState(0);
  const list = useAsync(() => call<Summary[]>("note.list", { q: q || undefined, tag: tag || undefined, collectionId: col || undefined }), [q, tag, col]);
  const tags = useAsync(() => call<string[]>("note.tags"), [list.data?.length]);
  const cols = useAsync(() => call<{ id: number; name: string; n: number }[]>("collection.list"), []);
  const cits = useAsync(() => call<Cit[]>("citation.list"), []);
  const [cur, setCur] = useState<Note | null>(null);
  const [mode, setMode] = useState<"notes" | "citations">("notes");
  const [dirty, setDirty] = useState(false); const [err, setErr] = useState<string | null>(null); const [msg, setMsg] = useState<string | null>(null); const [refInput, setRefInput] = useState<string | null>(null);
  const t = useDefaultTranslation();
  const noteIntent = useApp((s) => s.noteId);

  const open = useCallback(async (id: number) => { try { setCur(await call<Note>("note.get", { id })); setDirty(false); setErr(null); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); } }, []);
  useEffect(() => { if (noteIntent) { void open(noteIntent); useApp.getState().set({ noteId: null }); } }, [noteIntent, open]);
  const create = async () => { const id = await call<number>("note.save", { title: "Untitled note", body: "", tags: [], collectionId: col || null }); list.reload(); await open(id); };
  const save = async () => {
    if (!cur) return;
    try { await call("note.save", { id: cur.id, title: cur.title || "Untitled", body: cur.body, tags: cur.tags, collectionId: cur.collectionId }); setDirty(false); list.reload(); cols.reload(); setMsg("Saved"); setTimeout(() => setMsg(null), 1500); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
  };
  useEffect(() => { if (!dirty) return; const t2 = setTimeout(() => void save(), 1500); return () => clearTimeout(t2); }); // eslint-disable-line react-hooks/exhaustive-deps

  const citeText = useCallback((k: string) => { const c = cits.data?.find((x) => x.key === k); return c ? `(${[c.author, c.year].filter(Boolean).join(", ") || c.title})` : `[@${k}?]`; }, [cits.data]);
  const expand = useCallback((md: string) => md.replace(/\[\[([^\]]+)\]\]/g, (_, n) => `[${n}](#note:${encodeURIComponent(n)})`).replace(/\[@([\w-]+)\]/g, (_, k) => citeText(k)), [citeText]);
  const refs = useMemo(() => [...new Set((cur?.body.match(REF_RE) ?? []).filter((r) => parseRef(r)))], [cur?.body]);
  const used = useMemo(() => [...new Set([...(cur?.body.matchAll(/\[@([\w-]+)\]/g) ?? [])].map((m) => m[1]))].map((k) => cits.data?.find((c) => c.key === k)).filter(Boolean) as Cit[], [cur?.body, cits.data]);
  const bib = used.length ? "\n\n## References\n" + used.map((c) => `- ${[c.author, c.year && `(${c.year})`, `*${c.title}*`, c.publisher, c.pages && `pp. ${c.pages}`].filter(Boolean).join(". ")}`).join("\n") : "";
  const fullMd = cur ? expand(cur.body) + bib : "";
  const link = async (e: React.MouseEvent) => { const a = (e.target as HTMLElement).closest("a"); const h = a?.getAttribute("href"); if (h?.startsWith("#note:")) { e.preventDefault(); const r = await call<{ id: number } | null>("note.byTitle", { title: decodeURIComponent(h.slice(6)) }); if (r) { await save(); await open(r.id); } else setMsg("No note with that title yet"); } };
  const insertScripture = async (r: string) => { // window.prompt() is unavailable in Electron, so the reference comes from an inline field
    setRefInput(null); if (!r.trim() || !cur) return;
    if (!t) return setErr("Import a Bible translation first.");
    const v = await call<Verse[]>("scripture.passage", { translationId: t.id, ref: r });
    if (!v.length) return setErr("Passage not found in the imported translation.");
    setCur({ ...cur, body: `${cur.body}\n\n> ${v.map((x) => x.text).join(" ")}\n> — ${r} (${t.abbr})\n` }); setDirty(true);
  };
  const exp = async (kind: "md" | "html" | "pdf") => {
    if (!cur) return; await save();
    try {
      const p = kind === "md" ? await call<string | null>("export.text", { name: cur.title, ext: "md", content: `# ${cur.title}\n\n${fullMd}\n` })
        : kind === "html" ? await call<string | null>("export.text", { name: cur.title, ext: "html", content: exportHtml(cur.title, fullMd) })
        : await call<string | null>("export.pdf", { name: cur.title, html: exportHtml(cur.title, fullMd) });
      if (p) setMsg(`Exported to ${p}`);
    } catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
  };

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col">
      <PageHeader title="Research Notebook" meta="Offline" subtitle="Markdown notes with [[backlinks]], Scripture references, [@citations] and export." actions={<div className="flex gap-2"><Button variant={mode === "notes" ? "primary" : "default"} onClick={() => setMode("notes")}>Notes</Button><Button variant={mode === "citations" ? "primary" : "default"} onClick={() => setMode("citations")}>Citations</Button></div>} />
      {mode === "citations" ? <Citations cits={cits.data ?? []} reload={cits.reload} /> : (
        <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[17rem_1fr]">
          <aside className="flex min-h-0 flex-col gap-2">
            <div className="flex gap-2"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search notes…" aria-label="Search notes" className={inputCls} /><Button variant="primary" onClick={create} aria-label="New note"><Plus className="h-4 w-4" /></Button></div>
            <select value={col} onChange={(e) => setCol(Number(e.target.value))} aria-label="Collection" className={inputCls}><option value={0}>All notes</option>{cols.data?.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.n})</option>)}</select>
            {tags.data && tags.data.length > 0 && <div className="flex flex-wrap gap-1">{tags.data.map((x) => <button key={x} onClick={() => setTag(tag === x ? "" : x)} className={`rounded-full border px-2 py-0.5 text-[10px] ${tag === x ? "border-gold text-gold" : "border-line/15"}`}>#{x}</button>)}</div>}
            <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto">{list.data?.map((n) => <li key={n.id}><button onClick={async () => { await save(); await open(n.id); }} className={`w-full rounded-md px-3 py-2 text-left ${cur?.id === n.id ? "bg-charcoal" : "hover:bg-charcoal/50"}`}><span className="block truncate text-sm">{n.title}</span><span className="block truncate text-[11px] text-ivory/45">{n.preview}</span></button></li>)}
              {list.data?.length === 0 && <li className="p-2 text-xs text-ivory/50">No notes match.</li>}</ul>
            <form className="flex gap-1" onSubmit={async (e) => { e.preventDefault(); const f = new FormData(e.currentTarget); const name = String(f.get("c") ?? "").trim(); if (name) { await call("collection.create", { name }); cols.reload(); e.currentTarget.reset(); } }}><input name="c" placeholder="New collection" aria-label="New collection" className={`${inputCls} !py-1 text-xs`} /><Button type="submit">+</Button></form>
          </aside>
          <div className="flex min-h-0 flex-col">
            <ErrorNote error={err ?? list.error} />
            {!cur ? <EmptyState icon={NotebookPen} title="Select or create a note">Notes can hold Scripture, AI responses (use “Save to notebook” in any chat), commentary excerpts, observations and research questions.</EmptyState> : (
              <>
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <input value={cur.title} onChange={(e) => { setCur({ ...cur, title: e.target.value }); setDirty(true); }} aria-label="Title" className={`${inputCls} !w-72 font-serif text-lg`} />
                  <input value={cur.tags.join(", ")} onChange={(e) => { setCur({ ...cur, tags: e.target.value.split(",").map((x) => x.trim()).filter(Boolean) }); setDirty(true); }} placeholder="tags, comma separated" aria-label="Tags" className={`${inputCls} !w-52`} />
                  <select value={cur.collectionId ?? 0} onChange={(e) => { setCur({ ...cur, collectionId: Number(e.target.value) || null }); setDirty(true); }} aria-label="Move to collection" className={`${inputCls} !w-40`}><option value={0}>No collection</option>{cols.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
                  {refInput === null ? <Button onClick={() => setRefInput("")}>Insert Scripture</Button> : <span className="inline-flex gap-1"><input autoFocus value={refInput} onChange={(e) => setRefInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") void insertScripture(refInput); if (e.key === "Escape") setRefInput(null); }} placeholder="e.g. John 3:16-17" aria-label="Scripture reference" className={`${inputCls} !w-44`} /><Button onClick={() => void insertScripture(refInput)}>Insert</Button></span>}<Button onClick={() => exp("md")}>.md</Button><Button onClick={() => exp("html")}>.html</Button><Button onClick={() => exp("pdf")}>.pdf</Button>
                  <Button variant="danger" onClick={async () => { if (confirm("Delete this note?")) { await call("note.delete", { id: cur.id }); setCur(null); list.reload(); } }}>Delete</Button>
                  <span className="text-xs text-gold">{dirty ? "Unsaved…" : msg}</span>
                </div>
                <SplitView id="notebook" initial={0.5}
                  left={<textarea value={cur.body} onChange={(e) => { setCur({ ...cur, body: e.target.value }); setDirty(true); }} aria-label="Note body" placeholder="Write in Markdown. Link notes with [[Title]], cite with [@key]." className={`${inputCls} h-full min-h-[24rem] resize-none font-mono text-xs leading-relaxed`} />}
                  right={<div onClick={link}><Markdown text={fullMd || "*Preview appears here.*"} />
                    {cur.backlinks.length > 0 && <div className="mt-6"><p className="meta mb-1">Backlinks</p><ul className="text-sm">{cur.backlinks.map((b) => <li key={b.id}><button className="text-gold hover:underline" onClick={async () => { await save(); await open(b.id); }}>{b.title}</button></li>)}</ul></div>}
                    {refs.length > 0 && <div className="mt-6 space-y-2"><p className="meta">Scripture referenced</p>{refs.map((r) => <Passage key={r} refStr={r} compact />)}</div>}</div>} />
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Citations({ cits, reload }: { cits: Cit[]; reload: () => void }) {
  const blank = { key: "", author: "", title: "", year: "", publisher: "", pages: "" };
  const [f, setF] = useState(blank); const [err, setErr] = useState<string | null>(null);
  const field = (k: keyof typeof blank, label: string) => <label className="block text-xs text-ivory/60">{label}<input value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} className={`${inputCls} mt-1`} /></label>;
  return (
    <div className="grid max-w-4xl gap-6 lg:grid-cols-[20rem_1fr]">
      <form className="space-y-2" onSubmit={async (e) => { e.preventDefault(); try { await call("citation.save", Object.fromEntries(Object.entries(f).filter(([, v]) => v))); setF(blank); setErr(null); reload(); } catch (x) { setErr(x instanceof Error ? x.message : String(x)); } }}>
        {field("key", "Key (letters/numbers, used as [@key])")}{field("author", "Author")}{field("title", "Title")}{field("year", "Year")}{field("publisher", "Publisher")}{field("pages", "Pages")}<ErrorNote error={err} /><Button type="submit" variant="primary" disabled={!f.key || !f.title}>Save citation</Button></form>
      <ul className="space-y-2">{cits.length === 0 && <li className="text-sm text-ivory/50">No citations yet. Cite them in notes with [@key]; a bibliography is added on export.</li>}{cits.map((c) => <li key={c.id} className="flex justify-between rounded-lg border border-line/10 p-3 text-sm"><span><span className="font-mono text-xs text-gold">[@{c.key}]</span> {c.author} {c.year && `(${c.year})`} <em>{c.title}</em></span><button className="text-xs text-ivory/40 hover:text-gold" onClick={async () => { await call("citation.delete", { id: c.id }); reload(); }}>delete</button></li>)}</ul>
    </div>
  );
}
