"use client";
import Link from "next/link";
import { Settings2, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BOOKS } from "@shared/bible";
import { Passage } from "@/components/scripture/Passage";
import { Button, EmptyState, ErrorNote, GlassPanel, Kbd, Markdown, PageHeader, inputCls } from "@/components/ui";
import { call } from "@/lib/rpc";
import { useAsync } from "@/lib/useAsync";
import { useApp, useDefaultTranslation } from "@/stores/app";
import { BookOpen, GraduationCap } from "lucide-react";

const DAILY = ["Psalm 23:1-6", "Psalm 46:1-3", "John 1:1-5", "Romans 8:1", "Psalm 121:1-2", "Isaiah 40:28-31", "Matthew 5:3-10", "Philippians 4:6-8", "Psalm 27:1", "Lamentations 3:22-23", "Micah 6:8", "Colossians 3:12-14", "Psalm 90:12", "Proverbs 3:5-6"];
const PANELS = [["scripture", "Today’s Scripture"], ["study", "Continue studying"], ["practices", "Practices"], ["actions", "Quick actions"]] as const;
const KINDS = ["scripture", "prayer", "contemplation", "learning", "journaling", "recovery", "charity", "accountability"] as const;
const dayIndex = () => Math.floor(Date.now() / 86400000);

export default function Home() {
  const t = useDefaultTranslation();
  const [hidden, setHidden] = useState<string[]>([]); const [cust, setCust] = useState(false);
  useEffect(() => { try { setHidden(JSON.parse(localStorage.getItem("home:hidden") ?? "[]")); } catch { /* ignore */ } }, []);
  const toggle = (id: string) => { const n = hidden.includes(id) ? hidden.filter((x) => x !== id) : [...hidden, id]; setHidden(n); try { localStorage.setItem("home:hidden", JSON.stringify(n)); } catch { /* ignore */ } };
  const show = (id: string) => !hidden.includes(id);
  const ref = DAILY[dayIndex() % DAILY.length];
  const [refl, setRefl] = useState<string | null>(null); const [busy, setBusy] = useState(false); const [err, setErr] = useState<string | null>(null);
  const recent = useAsync(() => call<{ book: number; chapter: number; readAt: string }[]>("history.recent", { limit: 4 }), []);
  const courses = useAsync(() => call<{ id: number; title: string; lessons: number; completed: number }[]>("academy.recent"), []);
  const tree = useAsync(() => call<{ courses: { id: number; title: string; lessons: number }[] }[]>("academy.tree"), []);
  const suggested = (tree.data ?? []).flatMap((d) => d.courses).filter((c) => c.lessons > 0 && ["Introduction to the Bible", "Prayer", "Problem of Evil", "Early Christianity"].includes(c.title));
  const prac = useAsync(() => call<{ perWeek: { wk: string; kind: string; n: number; minutes: number }[]; thisWeek: { kind: string; n: number; minutes: number }[]; recent: { kind: string; minutes: number; ref: string | null; at: string }[] }>("practice.summary", { weeks: 12 }), []);
  const [kind, setKind] = useState<(typeof KINDS)[number]>("charity"); const [mins, setMins] = useState(0);
  const router = (href: string, intent?: string) => { useApp.getState().set({ intent: intent ?? null }); };
  const weekly = Object.values((prac.data?.perWeek ?? []).reduce<Record<string, { wk: string; practices: number }>>((m, r) => { (m[r.wk] ??= { wk: r.wk, practices: 0 }).practices += r.n; return m; }, {}));

  const reflect = async () => {
    setBusy(true); setErr(null);
    try {
      const v = t ? await call<{ text: string }[]>("scripture.passage", { translationId: t.id, ref }) : [];
      if (!v.length) throw new Error("Import a Bible translation containing this passage to generate a reflection grounded in the text.");
      setRefl(await call<string>("ai.complete", { profile: "companion", prompt: `Write a brief daily reflection (about 150 words) on ${ref}: first cite the passage, then explain its context, then offer two open questions for the reader. Do not claim this is a message from God for the reader.`, context: `${ref} (${t!.abbr}): ${v.map((x) => x.text).join(" ")}` }));
    } catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
    setBusy(false);
  };

  return (
    <>
      <PageHeader title="Welcome to the Sanctuary" meta="Home" subtitle="A quiet place to study, reflect and grow. Everything here stays on this computer."
        actions={<div className="relative"><Button variant="ghost" onClick={() => setCust(!cust)} aria-label="Customise dashboard"><Settings2 className="h-4 w-4" /></Button>
          {cust && <div className="glass absolute right-0 z-10 mt-1 w-52 rounded-lg p-3 text-sm">{PANELS.map(([id, l]) => <label key={id} className="flex items-center gap-2 py-1"><input type="checkbox" checked={show(id)} onChange={() => toggle(id)} className="accent-[rgb(var(--gold))]" />{l}</label>)}</div>}</div>} />
      <div className="grid gap-5 lg:grid-cols-2">
        {show("scripture") && (
          <GlassPanel className="p-6"><p className="meta mb-3">Today’s Scripture</p><Passage refStr={ref} />
            <div className="mt-3"><Button onClick={reflect} disabled={busy}><Sparkles className="mr-1 inline h-3.5 w-3.5" />{busy ? "Reflecting locally…" : "Optional reflection"}</Button></div>
            <div className="mt-2"><ErrorNote error={err} /></div>
            {refl && <div className="mt-3"><Markdown text={refl} /><p className="mt-1 font-mono text-[10px] text-ivory/40">AI-generated reflection — not divine revelation.</p></div>}
            {recent.data && recent.data.length > 0 && <div className="mt-4"><p className="meta mb-1">Recently read</p><p className="text-sm">{recent.data.map((r) => `${BOOKS[r.book - 1].name} ${r.chapter}`).join(" · ")}</p></div>}</GlassPanel>)}
        {show("study") && (
          <GlassPanel className="p-6"><p className="meta mb-3">Continue studying</p>
            {courses.data && courses.data.length > 0 ? <ul className="space-y-3">{courses.data.map((c) => <li key={c.id}><Link href="/academy/" onClick={() => useApp.getState().set({ courseId: c.id })} className="text-sm text-gold hover:underline">{c.title}</Link><div className="mt-1 h-1 rounded bg-charcoal"><div className="h-1 rounded bg-gold/70" style={{ width: `${(c.completed / Math.max(1, c.lessons)) * 100}%` }} /></div><p className="mt-0.5 text-[11px] text-ivory/45">{c.completed}/{c.lessons} lessons</p></li>)}</ul>
              : <div><p className="mb-3 text-sm text-ivory/65">Pick a course to begin. Everything is bundled and works offline; progress is recorded only from what you actually complete.</p>
                <ul className="space-y-2">{suggested.map((c) => <li key={c.id}><Link href="/academy/" onClick={() => useApp.getState().set({ courseId: c.id })} className="text-sm text-gold hover:underline">{c.title}</Link> <span className="meta">{c.lessons} lessons</span></li>)}</ul>
                <Link href="/academy/" className="mt-3 inline-block text-xs text-ivory/60 hover:text-gold">Browse all {tree.data?.reduce((n, d) => n + d.courses.length, 0) ?? ""} courses →</Link></div>}</GlassPanel>)}
        {show("practices") && (
          <GlassPanel className="p-6 lg:col-span-2"><p className="meta mb-1">Reflective practices</p><p className="mb-4 max-w-xl text-xs text-ivory/50">An optional record of what you’ve done — not a score. Nothing here measures holiness or spiritual maturity.</p>
            <div className="grid gap-6 md:grid-cols-[1fr_18rem]">
              {weekly.length ? <div role="img" aria-label="Bar chart of practices recorded per week" className="h-48"><ResponsiveContainer><BarChart data={weekly}><CartesianGrid stroke="rgba(232,224,210,0.1)" vertical={false} /><XAxis dataKey="wk" tick={{ fill: "rgb(110,118,132)", fontSize: 10 }} /><YAxis allowDecimals={false} tick={{ fill: "rgb(110,118,132)", fontSize: 10 }} /><Tooltip contentStyle={{ background: "#17171D", border: "1px solid #333" }} /><Bar dataKey="practices" fill="rgb(198,165,107)" radius={[3, 3, 0, 0]} /></BarChart></ResponsiveContainer></div>
                : <EmptyState icon={BookOpen} title="Your practice log begins with your first session">Reading Scripture, finishing a lesson, a prayer or Lectio session, journaling and urge sessions add entries here automatically. Try a short one now:
                  <div className="mt-3 flex flex-wrap justify-center gap-2"><Link href="/scripture/" className="rounded-md border border-line/20 px-3 py-1.5 text-xs hover:bg-charcoal">Read a chapter</Link><Link href="/prayer/" onClick={() => router("/prayer/", "silent")} className="rounded-md border border-line/20 px-3 py-1.5 text-xs hover:bg-charcoal">Five minutes of silence</Link><Link href="/academy/" className="rounded-md border border-line/20 px-3 py-1.5 text-xs hover:bg-charcoal">Start a lesson</Link></div></EmptyState>}
              <div><p className="meta mb-1">This week</p>{prac.data?.thisWeek.length ? <ul className="space-y-0.5 text-sm">{prac.data.thisWeek.map((r) => <li key={r.kind} className="flex justify-between"><span className="capitalize">{r.kind}</span><span className="font-mono text-xs text-ivory/55">{r.n}×{r.minutes ? ` · ${r.minutes} min` : ""}</span></li>)}</ul> : <p className="text-sm text-ivory/50">—</p>}
                <form className="mt-4 flex gap-1" onSubmit={async (e) => { e.preventDefault(); await call("practice.log", { kind, minutes: mins }); prac.reload(); }}><select value={kind} onChange={(e) => setKind(e.target.value as typeof kind)} aria-label="Practice" className={`${inputCls} !py-1 text-xs`}>{KINDS.map((k) => <option key={k}>{k}</option>)}</select><input type="number" min={0} value={mins} onChange={(e) => setMins(Number(e.target.value))} aria-label="Minutes" className={`${inputCls} !w-16 !py-1 text-xs`} /><Button type="submit">Log</Button></form></div></div></GlassPanel>)}
        {show("actions") && (
          <GlassPanel className="p-6 lg:col-span-2"><p className="meta mb-3">Quick actions</p>
            <div className="flex flex-wrap gap-2">{([["/heaven-room/", "Enter Heaven Room"], ["/prayer/", "Begin Prayer"], ["/scripture/", "Open Scripture"], ["/academy/", "Continue Course"], ["/inner-sanctum/", "Open Inner Sanctum"], ["/discernment/", "Start AI Theology Session"]] as const).map(([h, l]) => <Link key={h} href={h} className="rounded-md border border-line/20 px-3 py-1.5 text-sm text-ivory/80 hover:bg-charcoal">{l}</Link>)}
              <Link href="/prayer/" onClick={() => router("/prayer/", "silent")} className="rounded-md border border-line/20 px-3 py-1.5 text-sm text-ivory/80 hover:bg-charcoal">Begin Silent Contemplation</Link></div></GlassPanel>)}
      </div>
      <p className="mt-6 flex items-center gap-2 text-xs text-ivory/50">Press <Kbd>Ctrl</Kbd> <Kbd>K</Kbd> for commands and search.</p>
    </>
  );
}
