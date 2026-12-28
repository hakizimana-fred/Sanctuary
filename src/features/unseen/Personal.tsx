"use client";
import { useEffect, useState } from "react";
import { Button, ErrorNote, Tabs, inputCls } from "@/components/ui";
import { VaultGuard } from "@/components/ui/VaultGuard";
import { call } from "@/lib/rpc";
import { useAsync } from "@/lib/useAsync";
import { ReflectionBox } from "./EntryView";
import { archiveById } from "./content/archive";
import { EXPERIENCES } from "./content/experiences";
import { DELIVERANCE_PATHS, DELIVERANCE_STEPS } from "./content/categories";
import type { Journey } from "./Journey";
import { entryById } from "./search";
import { EntryCard } from "./Sections";
import { useBookmarks } from "./ui";

type Tab = "bookmarks" | "journal" | "journeys" | "collections" | "history";
type Go = (hash: string) => void;
interface Col { id: number; name: string; entries: string[] }
interface Visit { entryId: string; visits: number; lastAt: string }

export function Personal({ go }: { go: Go }) {
  const [tab, setTab] = useState<Tab>("bookmarks");
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-serif text-4xl text-ivory">Personal Reflection</h1>
      <p className="mt-2 max-w-2xl text-sm text-ivory/65">Your bookmarks, reflections and collections. They are kept on this computer only, and encrypted with your passphrase if you have turned the vault on in Settings.</p>
      <div className="mt-5" />
      <Tabs tabs={[{ id: "bookmarks", label: "Bookmarks" }, { id: "journal", label: "Journal" }, { id: "journeys", label: "Journeys" }, { id: "collections", label: "Collections" }, { id: "history", label: "Visited" }]} value={tab} onChange={setTab} />
      {tab === "bookmarks" && <Bookmarks go={go} />}
      {tab === "journal" && <VaultGuard><Journal go={go} /></VaultGuard>}
      {tab === "journeys" && <VaultGuard><Journeys go={go} /></VaultGuard>}
      {tab === "collections" && <VaultGuard><Collections go={go} /></VaultGuard>}
      {tab === "history" && <History go={go} />}
    </div>
  );
}

function Bookmarks({ go }: { go: Go }) {
  const { ids, loaded, load } = useBookmarks();
  useEffect(() => { if (!loaded) void load(); }, [loaded, load]);
  const entries = ids.map((i) => entryById(i)).filter((e) => !!e);
  const sources = ids.map((i) => archiveById(i)).filter((a) => !!a);
  if (!entries.length && !sources.length) return <p className="text-sm text-ivory/55">Nothing saved yet. Use the bookmark button on any recitation.</p>;
  return <ul className="space-y-2">{entries.map((e) => <EntryCard key={e!.id} e={e!} go={go} />)}{sources.map((a) => <li key={a!.id}><button onClick={() => go(`archive/${a!.id}`)} className="w-full rounded-lg border border-line/10 px-4 py-3 text-left font-serif text-lg hover:border-gold/30">{a!.title}</button></li>)}</ul>;
}

function Journal({ go }: { go: Go }) {
  const { data } = useAsync(() => call<{ id: number; entryId: string | null; body: string; createdAt: string }[]>("unseen.reflections", {}), []);
  const linked = (data ?? []).filter((r) => r.entryId);
  return (
    <div>
      <p className="meta mb-1">Free journal</p>
      <ReflectionBox entryId={null} />
      {linked.length > 0 && <>
        <p className="meta mb-2 mt-8">Reflections on recitations</p>
        <ul className="space-y-3">{linked.map((r) => { const e = entryById(r.entryId!); return (
          <li key={r.id} className="rounded-lg border border-line/10 bg-obsidian/30 px-4 py-3">
            <button onClick={() => go(`entry/${r.entryId}`)} className="font-serif text-lg text-gold hover:underline">{e?.title ?? r.entryId}</button>
            <p className="mt-1 whitespace-pre-wrap text-sm text-ivory/80">{r.body}</p><p className="mt-1 text-[11px] text-ivory/45">{r.createdAt.slice(0, 10)}</p>
          </li>); })}</ul>
      </>}
    </div>
  );
}

function Collections({ go }: { go: Go }) {
  const { data, error, reload } = useAsync(() => call<Col[]>("unseen.collections"), []);
  const { ids } = useBookmarks();
  const [name, setName] = useState("");
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div>
      <form className="flex gap-2" onSubmit={(ev) => { ev.preventDefault(); if (!name.trim()) return; void call("unseen.collection.create", { name: name.trim() }).then(() => { setName(""); reload(); }); }}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New collection, e.g. “Evening readings”" aria-label="Collection name" className={inputCls} />
        <Button type="submit" variant="primary" disabled={!name.trim()}>Create</Button>
      </form>
      <ErrorNote error={error} />
      <ul className="mt-4 space-y-3">
        {(data ?? []).map((c) => (
          <li key={c.id} className="rounded-lg border border-line/10 bg-obsidian/30 px-4 py-3">
            <div className="flex items-center justify-between"><button onClick={() => setOpen(open === c.id ? null : c.id)} className="font-serif text-xl text-ivory hover:text-gold">{c.name}<span className="meta ml-2">{c.entries.length}</span></button>
              <button onClick={() => { void call("unseen.collection.delete", { id: c.id }).then(reload); }} className="text-xs text-ivory/45 hover:text-red-300">Delete</button></div>
            <ul className="mt-2 space-y-1">{c.entries.map((id) => <li key={id} className="flex justify-between text-sm"><button onClick={() => go(`entry/${id}`)} className="text-ivory/80 hover:text-gold">{entryById(id)?.title ?? id}</button><button onClick={() => { void call("unseen.collection.toggle", { collectionId: c.id, entryId: id }).then(reload); }} className="text-xs text-ivory/40 hover:text-red-300">Remove</button></li>)}</ul>
            {open === c.id && (
              <div className="mt-3 border-t border-line/10 pt-3">
                <p className="meta mb-1">Add from your bookmarks</p>
                {ids.filter((i) => entryById(i) && !c.entries.includes(i)).map((i) => <button key={i} onClick={() => { void call("unseen.collection.toggle", { collectionId: c.id, entryId: i }).then(reload); }} className="mr-2 mt-1 rounded-full border border-line/15 px-2.5 py-0.5 text-xs text-ivory/70 hover:border-gold/40">{entryById(i)!.title}</button>)}
                {ids.filter((i) => entryById(i) && !c.entries.includes(i)).length === 0 && <p className="text-xs text-ivory/45">Bookmark more recitations to add them here.</p>}
              </div>
            )}
          </li>
        ))}
      </ul>
      {data && data.length === 0 && <p className="mt-4 text-sm text-ivory/55">No collections yet.</p>}
    </div>
  );
}

function History({ go }: { go: Go }) {
  const { data } = useAsync(() => call<Visit[]>("unseen.visits"), []);
  if (!data?.length) return <p className="text-sm text-ivory/55">Recitations and experiences you open will appear here.</p>;
  const doneIds = new Set(data.filter((v) => v.entryId.startsWith("done-")).map((v) => v.entryId.slice(5)));
  const rows = data.filter((v) => !v.entryId.startsWith("done-"));
  return <ul className="space-y-1">{rows.map((v) => {
    const exp = v.entryId.startsWith("exp-") ? EXPERIENCES.find((x) => x.id === v.entryId.slice(4)) : undefined;
    return (
      <li key={v.entryId} className="flex justify-between gap-3 text-sm">
        <button onClick={() => go(exp ? `experiences/${exp.id}` : `entry/${v.entryId}`)} className="text-left text-ivory/85 hover:text-gold">{exp ? <><span className="meta mr-2">Experience</span>{exp.title}{doneIds.has(exp.id) && <span className="ml-2 text-xs text-gold/80">completed</span>}</> : entryById(v.entryId)?.title ?? v.entryId}</button>
        <span className="shrink-0 text-xs text-ivory/45">{v.visits}× · {v.lastAt.slice(0, 10)}</span>
      </li>
    );
  })}</ul>;
}

function Journeys({ go }: { go: Go }) {
  const { data } = useAsync(() => call<Journey[]>("unseen.journeys"), []);
  if (!data?.length) return <p className="text-sm text-ivory/55">No deliverance journeys begun. Your progress and commitments will appear here, privately.</p>;
  return (
    <ul className="space-y-3">{data.map((j) => { const p = DELIVERANCE_PATHS.find((x) => x.id === j.pathId); return p && (
      <li key={j.pathId} className="rounded-lg border border-line/10 bg-obsidian/30 p-4">
        <div className="flex items-start justify-between gap-3"><button onClick={() => go(`deliverance/${p.id}`)} className="font-serif text-2xl text-ivory hover:text-gold">{p.title}</button><span className="meta">{j.completedAt ? `Completed ${j.completedAt.slice(0, 10)}` : `Step ${j.step} of 7: ${DELIVERANCE_STEPS[j.step - 1]}`}</span></div>
        {j.commitment && <p className="mt-2 text-sm text-ivory/75"><span className="text-ivory/45">Commitment: </span>{j.commitment}</p>}
        <p className="mt-1 text-xs text-ivory/40">Last updated {j.updatedAt.slice(0, 10)}</p>
      </li>
    ); })}</ul>
  );
}
