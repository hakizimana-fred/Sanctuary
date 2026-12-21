"use client";
import { Sparkles } from "lucide-react";
import { useState } from "react";
import { Passage } from "@/components/scripture/Passage";
import { Button, EmptyState, ErrorNote, GlassPanel, inputCls } from "@/components/ui";
import { call } from "@/lib/rpc";
import { useAsync } from "@/lib/useAsync";
import { useDefaultTranslation } from "@/stores/app";
import { LIBRARY_CATEGORIES } from "./library";
import type { Verse } from "@shared/bible";

export const CATEGORIES = [...LIBRARY_CATEGORIES, "Intercession", "Sermon prayers"];
interface Prayer { id: number; category: string; title: string; body: string; scriptureRef: string | null; aiGenerated: boolean; updatedAt: string }

export function Composer() {
  const list = useAsync(() => call<Prayer[]>("prayer.list"), []);
  const t = useDefaultTranslation();
  const blank = { id: undefined as number | undefined, category: CATEGORIES[0], title: "", body: "", scriptureRef: "", aiGenerated: false };
  const [f, setF] = useState(blank); const [notes, setNotes] = useState(""); const [busy, setBusy] = useState(false); const [err, setErr] = useState<string | null>(null);
  const [filter, setFilter] = useState("");
  const draft = async () => {
    setBusy(true); setErr(null);
    try {
      let ctx = "";
      if (f.scriptureRef && t) { const v = await call<Verse[]>("scripture.passage", { translationId: t.id, ref: f.scriptureRef }); if (v.length) ctx = `Scripture (${f.scriptureRef}, ${t.abbr}): ${v.map((x) => x.text).join(" ")}`; }
      const text = await call<string>("ai.complete", { profile: "formation", prompt: `Write a short, sincere, first-person prayer draft (80-150 words) in the category "${f.category}". Personal notes from the user: ${notes || "(none)"}. Plain language, no claims that God has spoken, no promises on God's behalf. Output only the prayer text.`, context: ctx || undefined });
      setF({ ...f, body: text.trim(), aiGenerated: true, title: f.title || `${f.category} (draft)` });
    } catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
    setBusy(false);
  };
  const save = async () => { try { await call("prayer.save", { ...f, scriptureRef: f.scriptureRef || undefined }); setF(blank); setNotes(""); list.reload(); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); } };
  return (
    <div className="grid gap-5 lg:grid-cols-[26rem_1fr]">
      <GlassPanel className="h-fit space-y-3 p-5">
        <p className="meta">{f.id ? "Edit prayer" : "Compose a prayer"}</p>
        <select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} aria-label="Category" className={inputCls}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
        <input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Title" aria-label="Title" className={inputCls} />
        <input value={f.scriptureRef} onChange={(e) => setF({ ...f, scriptureRef: e.target.value })} placeholder="Scripture (e.g. Psalm 51:1-3)" aria-label="Scripture reference" className={inputCls} />
        {f.scriptureRef && <Passage refStr={f.scriptureRef} compact />}
        <textarea value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} rows={9} placeholder="Write your prayer in your own words…" aria-label="Prayer" className={`${inputCls} scripture !text-base`} />
        {f.aiGenerated && <p className="rounded border border-gold/30 bg-gold/5 px-2 py-1 text-[11px] text-gold">AI-generated draft — words offered for your use, not a message from God. Edit freely.</p>}
        <details className="text-xs text-ivory/60"><summary className="cursor-pointer">Draft with AI</summary><textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder="What do you want to bring to prayer? (optional)" aria-label="Notes for AI draft" className={`${inputCls} mt-2`} /><Button className="mt-2" disabled={busy} onClick={draft}><Sparkles className="mr-1 inline h-3.5 w-3.5" />{busy ? "Drafting locally…" : "Generate draft"}</Button></details>
        <ErrorNote error={err} />
        <div className="flex gap-2"><Button variant="primary" disabled={!f.title.trim() || !f.body.trim()} onClick={save}>Save prayer</Button>{f.id && <Button onClick={() => setF(blank)}>Cancel</Button>}</div>
      </GlassPanel>
      <div className="space-y-3">
        <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter by category" className={`${inputCls} !w-60`}><option value="">All categories</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
        <ErrorNote error={list.error} />
        {list.data?.length === 0 && <EmptyState icon={Sparkles} title="You haven’t saved any prayers yet">Write your own with the form, draft one with the local AI, or open the Prayer library tab and save one to start with. Your prayers stay on this computer (encrypted if you enabled the vault).</EmptyState>}
        {list.data?.filter((p) => !filter || p.category === filter).map((p) => (
          <GlassPanel key={p.id} className="p-4"><div className="flex items-start justify-between"><div><p className="meta">{p.category}{p.aiGenerated ? " · AI-generated draft" : ""}</p><h3 className="font-serif text-lg">{p.title}</h3></div>
            <div className="flex gap-2 text-xs"><button className="text-ivory/50 hover:text-gold" onClick={() => setF({ id: p.id, category: p.category, title: p.title, body: p.body, scriptureRef: p.scriptureRef ?? "", aiGenerated: p.aiGenerated })}>edit</button><button className="text-ivory/50 hover:text-gold" onClick={async () => { await call("prayer.delete", { id: p.id }); list.reload(); }}>delete</button></div></div>
            {p.scriptureRef && <p className="mt-1 font-mono text-[11px] text-gold">{p.scriptureRef}</p>}<p className="scripture mt-2 whitespace-pre-wrap !text-base">{p.body}</p></GlassPanel>
        ))}
      </div>
    </div>
  );
}

export function Lists() {
  const lists = useAsync(() => call<{ id: number; name: string; items: { id: number; text: string; status: string }[] }[]>("plist.all"), []);
  const [name, setName] = useState(""); const [item, setItem] = useState<Record<number, string>>({});
  return (
    <div className="max-w-3xl space-y-4">
      <form className="flex gap-2" onSubmit={async (e) => { e.preventDefault(); if (!name.trim()) return; await call("plist.create", { name }); setName(""); lists.reload(); }}><input value={name} onChange={(e) => setName(e.target.value)} placeholder="New private prayer list (e.g. Family, Church, Gratitude)" aria-label="New list name" className={inputCls} /><Button type="submit">Create</Button></form>
      <ErrorNote error={lists.error} />
      {lists.data?.length === 0 && <EmptyState icon={Sparkles} title="No prayer lists">Create a list to keep track of people and situations you want to pray for.</EmptyState>}
      {lists.data?.map((l) => (
        <GlassPanel key={l.id} className="p-4"><div className="flex justify-between"><h3 className="font-serif text-lg">{l.name}</h3><button className="text-xs text-ivory/40 hover:text-gold" onClick={async () => { await call("plist.delete", { id: l.id }); lists.reload(); }}>delete list</button></div>
          <ul className="mt-2 space-y-1.5 text-sm">{l.items.map((i) => <li key={i.id} className="flex items-center justify-between gap-2"><span className={i.status === "answered" ? "text-ivory/50 line-through" : ""}>{i.text}</span>
            <span className="flex items-center gap-2"><select value={i.status} aria-label="Status" onChange={async (e) => { await call("plist.setStatus", { id: i.id, status: e.target.value }); lists.reload(); }} className="rounded border border-line/20 bg-charcoal px-1 py-0.5 text-[11px]"><option value="open">open</option><option value="ongoing">ongoing</option><option value="answered">answered</option></select>
              <button aria-label="Remove" className="text-ivory/40 hover:text-gold" onClick={async () => { await call("plist.deleteItem", { id: i.id }); lists.reload(); }}>×</button></span></li>)}</ul>
          <form className="mt-3 flex gap-2" onSubmit={async (e) => { e.preventDefault(); const t = item[l.id]?.trim(); if (!t) return; await call("plist.addItem", { listId: l.id, text: t }); setItem({ ...item, [l.id]: "" }); lists.reload(); }}><input value={item[l.id] ?? ""} onChange={(e) => setItem({ ...item, [l.id]: e.target.value })} placeholder="Add a request" aria-label="Add request" className={inputCls} /><Button type="submit">Add</Button></form></GlassPanel>
      ))}
    </div>
  );
}
