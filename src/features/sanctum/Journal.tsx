"use client";
import { BookText } from "lucide-react";
import { useMemo, useState } from "react";
import { Button, EmptyState, ErrorNote, GlassPanel, inputCls } from "@/components/ui";
import { call } from "@/lib/rpc";
import { useAsync } from "@/lib/useAsync";

interface Entry { id: number; date: string; kind: string; title: string; body: string; tags: string[] }
const KINDS = ["daily", "scripture", "prayer", "struggle", "gratitude", "insight", "free"];
const today = () => new Date().toISOString().slice(0, 10);

export function Journal() {
  const [month, setMonth] = useState(today().slice(0, 7)); const [day, setDay] = useState<string | null>(null);
  const [q, setQ] = useState(""); const [tag, setTag] = useState("");
  const all = useAsync(() => call<Entry[]>("journal.list", { q: q || undefined, tag: tag || undefined }), [q, tag]);
  const [edit, setEdit] = useState<Partial<Entry> | null>(null); const [tags, setTags] = useState(""); const [err, setErr] = useState<string | null>(null);
  const dates = useMemo(() => new Set(all.data?.map((e) => e.date)), [all.data]);
  const allTags = useMemo(() => [...new Set(all.data?.flatMap((e) => e.tags))].sort(), [all.data]);
  const [y, m] = month.split("-").map(Number);
  const first = new Date(y, m - 1, 1).getDay(); const days = new Date(y, m, 0).getDate();
  const shown = all.data?.filter((e) => (day ? e.date === day : e.date.startsWith(month)) || q || tag) ?? [];
  const shift = (d: number) => { const dt = new Date(y, m - 1 + d, 1); setMonth(`${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`); setDay(null); };
  const save = async () => {
    if (!edit?.body?.trim()) return;
    try { await call("journal.save", { id: edit.id, date: edit.date ?? today(), kind: edit.kind ?? "daily", title: edit.title ?? "", body: edit.body, tags: tags.split(",").map((t) => t.trim()).filter(Boolean) }); setEdit(null); all.reload(); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
  };
  if (edit) return (
    <GlassPanel className="max-w-2xl space-y-3 p-5">
      <div className="flex gap-2"><input type="date" value={edit.date ?? today()} onChange={(e) => setEdit({ ...edit, date: e.target.value })} aria-label="Date" className={`${inputCls} !w-40`} /><select value={edit.kind ?? "daily"} onChange={(e) => setEdit({ ...edit, kind: e.target.value })} aria-label="Type" className={`${inputCls} !w-40`}>{KINDS.map((k) => <option key={k}>{k}</option>)}</select></div>
      <input value={edit.title ?? ""} onChange={(e) => setEdit({ ...edit, title: e.target.value })} placeholder="Title (optional)" aria-label="Title" className={inputCls} />
      <textarea value={edit.body ?? ""} onChange={(e) => setEdit({ ...edit, body: e.target.value })} rows={14} placeholder="Write freely. This stays on your computer." aria-label="Entry" className={`${inputCls} scripture !text-base`} />
      <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="Tags, comma separated" aria-label="Tags" className={inputCls} /><ErrorNote error={err} />
      <div className="flex gap-2"><Button variant="primary" onClick={save}>Save</Button><Button onClick={() => setEdit(null)}>Cancel</Button></div>
    </GlassPanel>
  );
  return (
    <div className="grid gap-5 lg:grid-cols-[20rem_1fr]">
      <div className="space-y-4">
        <Button variant="primary" className="w-full" onClick={() => { setEdit({ date: day ?? today() }); setTags(""); }}>New entry</Button>
        <GlassPanel className="p-4"><div className="mb-2 flex items-center justify-between"><button onClick={() => shift(-1)} aria-label="Previous month" className="px-2">‹</button><span className="font-mono text-xs">{month}</span><button onClick={() => shift(1)} aria-label="Next month" className="px-2">›</button></div>
          <div className="grid grid-cols-7 gap-1 text-center text-[11px]">{"SMTWTFS".split("").map((d, i) => <span key={i} className="text-ivory/35">{d}</span>)}{Array.from({ length: first }, (_, i) => <span key={"b" + i} />)}
            {Array.from({ length: days }, (_, i) => { const d = `${month}-${String(i + 1).padStart(2, "0")}`; return <button key={d} onClick={() => setDay(day === d ? null : d)} className={`relative rounded py-1 ${day === d ? "bg-gold/20 text-gold" : "hover:bg-charcoal"}`}>{i + 1}{dates.has(d) && <span className="absolute bottom-0 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-gold" />}</button>; })}</div></GlassPanel>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search journal…" aria-label="Search journal" className={inputCls} />
        {allTags.length > 0 && <div className="flex flex-wrap gap-1">{allTags.map((t) => <button key={t} onClick={() => setTag(tag === t ? "" : t)} className={`rounded-full border px-2 py-0.5 text-[11px] ${tag === t ? "border-gold text-gold" : "border-line/15"}`}>#{t}</button>)}</div>}
      </div>
      <div className="space-y-3"><ErrorNote error={all.error} />
        {shown.length === 0 && <EmptyState icon={BookText} title="No entries">{day ? `Nothing written on ${day}.` : "Your private journal is empty for this view."}</EmptyState>}
        {shown.map((e) => <GlassPanel key={e.id} className="p-4"><div className="flex items-start justify-between"><div><p className="meta">{e.date} · {e.kind}</p>{e.title && <h3 className="font-serif text-lg">{e.title}</h3>}</div>
          <div className="flex gap-2 text-xs"><button className="text-ivory/50 hover:text-gold" onClick={() => { setEdit(e); setTags(e.tags.join(", ")); }}>edit</button><button className="text-ivory/50 hover:text-gold" onClick={async () => { await call("journal.delete", { id: e.id }); all.reload(); }}>delete</button></div></div>
          <p className="scripture mt-2 whitespace-pre-wrap !text-base">{e.body}</p>{e.tags.length > 0 && <p className="mt-2 font-mono text-[10px] text-bronze">{e.tags.map((t) => `#${t}`).join(" ")}</p>}</GlassPanel>)}</div>
    </div>
  );
}
