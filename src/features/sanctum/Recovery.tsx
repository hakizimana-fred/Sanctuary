"use client";
import { HeartHandshake } from "lucide-react";
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button, EmptyState, ErrorNote, GlassPanel, inputCls } from "@/components/ui";
import { call } from "@/lib/rpc";
import { useAsync } from "@/lib/useAsync";
import { useApp } from "@/stores/app";
import { HELP, TEMPLATES } from "./learn";

export interface Goal { id: number; name: string; category: string; why: string; startedAt: string; habits: { id: number; text: string }[]; urgeCount: number }
const CATEGORIES = ["Pornography use", "Compulsive sexual behaviour", "Gambling", "Substance use", "Excessive social media", "Anger", "Procrastination", "Lying", "Other"];
const GOLD = "rgb(198,165,107)", SLATE = "rgb(110,118,132)", GRID = "rgba(232,224,210,0.1)";

export function useGoals() { return useAsync(() => call<Goal[]>("goal.list"), []); }

export function Overview() {
  const ov = useAsync(() => call<{ urgeWeeks: { wk: string; urges: number; avgStart: number; avgEnd: number | null }[]; topTriggers: [string, number][]; topEmotions: [string, number][]; totals: { urges: number; triggers: number; contacted: number } }>("recovery.overview"), []);
  const ms = useAsync(() => call<{ id: number; title: string; note: string; at: string }[]>("milestone.list"), []);
  const [title, setTitle] = useState("");
  if (ov.error) return <ErrorNote error={ov.error} onRetry={ov.reload} />;
  const d = ov.data;
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <GlassPanel className="p-5 lg:col-span-2">
        <p className="meta mb-2">Your path, not a scorecard</p>
        <p className="max-w-2xl text-sm text-ivory/70">A hard day is information, not a verdict. This page shows patterns you have recorded so you can understand your triggers and notice what helps. It never rates you or counts a streak as the measure of recovery.</p>
        {d && <dl className="mt-4 flex flex-wrap gap-8 font-mono text-xs text-ivory/70"><div><dt className="meta">Urges worked through</dt><dd className="text-2xl text-ivory">{d.totals.urges}</dd></div><div><dt className="meta">Triggers understood</dt><dd className="text-2xl text-ivory">{d.totals.triggers}</dd></div><div><dt className="meta">Times you reached out</dt><dd className="text-2xl text-ivory">{d.totals.contacted}</dd></div></dl>}
      </GlassPanel>
      <GlassPanel className="p-5">
        <p className="meta mb-3">Urge intensity: start vs. end of each session (weekly average)</p>
        {!d || d.urgeWeeks.length === 0 ? <div className="space-y-3 text-sm text-ivory/75"><p>This chart fills in from your own records. A session takes a few minutes and walks you through: pause, ground, name the urge and its trigger, choose an alternative, optional Scripture and prayer, then record what happened.</p>
          <div className="flex flex-wrap gap-2"><Button variant="primary" onClick={() => useApp.getState().set({ intent: "urge" })}>Start a session</Button><Button onClick={() => useApp.getState().set({ intent: null })}>Not now</Button></div>
          <p className="text-xs text-ivory/50">New here? Open the <strong>Learn</strong> tab for short lessons on urges, triggers, habits, emotions, accountability and grace, or the <strong>Goals</strong> tab to start a plan from a template.</p></div> : (
          <div role="img" aria-label="Line chart of average urge intensity at start and end of sessions by week" className="h-56">
            <ResponsiveContainer><LineChart data={d.urgeWeeks}><CartesianGrid stroke={GRID} /><XAxis dataKey="wk" tick={{ fill: SLATE, fontSize: 10 }} /><YAxis domain={[0, 10]} tick={{ fill: SLATE, fontSize: 10 }} /><Tooltip contentStyle={{ background: "#17171D", border: "1px solid #333" }} />
              <Line dataKey="avgStart" name="Start" stroke={SLATE} dot /><Line dataKey="avgEnd" name="End" stroke={GOLD} dot /></LineChart></ResponsiveContainer></div>)}
      </GlassPanel>
      <GlassPanel className="p-5">
        <p className="meta mb-3">Sessions per week</p>
        {d && d.urgeWeeks.length > 0 ? <div role="img" aria-label="Bar chart of urge sessions per week" className="h-56"><ResponsiveContainer><BarChart data={d.urgeWeeks}><CartesianGrid stroke={GRID} vertical={false} /><XAxis dataKey="wk" tick={{ fill: SLATE, fontSize: 10 }} /><YAxis allowDecimals={false} tick={{ fill: SLATE, fontSize: 10 }} /><Tooltip contentStyle={{ background: "#17171D", border: "1px solid #333" }} /><Bar dataKey="urges" fill={GOLD} radius={[3, 3, 0, 0]} /></BarChart></ResponsiveContainer></div> : <p className="text-sm text-ivory/50">Nothing to show yet.</p>}
      </GlassPanel>
      <GlassPanel className="p-5"><p className="meta mb-2">Common triggers</p>{d?.topTriggers.length ? <ul className="space-y-1 text-sm">{d.topTriggers.map(([k, n]) => <li key={k}>{k} <span className="meta">×{n}</span></li>)}</ul> : <p className="text-sm text-ivory/50">Record entries in the trigger journal to see patterns.</p>}
        <p className="meta mb-2 mt-4">Common emotions</p>{d?.topEmotions.length ? <ul className="space-y-1 text-sm">{d.topEmotions.map(([k, n]) => <li key={k}>{k} <span className="meta">×{n}</span></li>)}</ul> : <p className="text-sm text-ivory/50">—</p>}</GlassPanel>
      <GlassPanel className="p-5"><p className="meta mb-2">Personal milestones</p>
        <form className="mb-3 flex gap-2" onSubmit={async (e) => { e.preventDefault(); if (!title.trim()) return; await call("milestone.add", { goalId: null, title }); setTitle(""); ms.reload(); }}><input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Told my friend the truth" aria-label="New milestone" className={inputCls} /><Button type="submit">Add</Button></form>
        <ul className="space-y-1.5 text-sm">{ms.data?.map((m) => <li key={m.id} className="flex justify-between gap-2"><span>{m.title}</span><span className="meta">{m.at}<button className="ml-2 hover:text-gold" aria-label="Delete milestone" onClick={async () => { await call("milestone.delete", { id: m.id }); ms.reload(); }}>×</button></span></li>)}{ms.data?.length === 0 && <li className="text-ivory/50">Milestones are yours to define: honest conversations, a hard evening handled, asking for help.</li>}</ul></GlassPanel>
    </div>
  );
}

export function Goals() {
  const goals = useGoals();
  const [f, setF] = useState({ name: "", category: CATEGORIES[0], why: "" });
  const [habit, setHabit] = useState<Record<number, string>>({});
  const [err, setErr] = useState<string | null>(null);
  return (
    <div className="grid gap-5 lg:grid-cols-[22rem_1fr]">
      <GlassPanel className="h-fit p-5">
        <p className="meta mb-3">New private goal</p>
        <form className="space-y-3" onSubmit={async (e) => { e.preventDefault(); try { await call("goal.create", f); setF({ ...f, name: "", why: "" }); goals.reload(); } catch (x) { setErr(x instanceof Error ? x.message : String(x)); } }}>
          <select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} aria-label="Category" className={inputCls}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
          <input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Name this goal in your own words" aria-label="Goal name" className={inputCls} />
          <textarea value={f.why} onChange={(e) => setF({ ...f, why: e.target.value })} rows={3} placeholder="Why does this matter to me?" aria-label="Why" className={inputCls} />
          <ErrorNote error={err} /><Button type="submit" variant="primary" disabled={!f.name.trim()}>Add goal</Button>
        </form>
      </GlassPanel>
      <div className="space-y-4">
        {goals.data?.length === 0 && <GlassPanel className="p-5"><p className="meta mb-1">Start from a template</p><p className="mb-3 text-xs text-ivory/55">Starter plans you can adjust or delete. Goals are private, and encrypted at rest if you enabled the vault.</p>
          <ul className="space-y-3">{TEMPLATES.map((t) => <li key={t.name} className="rounded-lg border border-line/10 p-3"><div className="flex items-start justify-between gap-3"><div><p className="font-serif text-lg">{t.name}</p><p className="text-xs italic text-ivory/55">“{t.why}”</p><p className="mt-1 text-xs text-ivory/60">Replacement habits: {t.habits.join(" · ")}</p></div>
            <Button onClick={async () => { try { const id = await call<number>("goal.create", { name: t.name, category: t.category, why: t.why }); for (const h of t.habits) await call("habit.add", { goalId: id, text: h }); goals.reload(); } catch (x) { setErr(x instanceof Error ? x.message : String(x)); } }}>Use this plan</Button></div></li>)}</ul></GlassPanel>}
        {goals.data?.map((g) => (
          <GlassPanel key={g.id} className="p-5">
            <div className="flex items-start justify-between"><div><h3 className="font-serif text-xl">{g.name}</h3><p className="meta mt-1">{g.category} · since {g.startedAt} · {g.urgeCount} urge session{g.urgeCount === 1 ? "" : "s"}</p></div>
              <Button variant="ghost" onClick={async () => { await call("goal.archive", { id: g.id }); goals.reload(); }}>Archive</Button></div>
            {g.why && <p className="mt-3 text-sm italic text-ivory/70">“{g.why}”</p>}
            <p className="meta mb-1 mt-4">Replacement habits</p>
            <ul className="space-y-1 text-sm">{g.habits.map((h) => <li key={h.id} className="flex justify-between">{h.text}<button className="text-ivory/40 hover:text-gold" aria-label="Remove habit" onClick={async () => { await call("habit.delete", { id: h.id }); goals.reload(); }}>×</button></li>)}</ul>
            <form className="mt-2 flex gap-2" onSubmit={async (e) => { e.preventDefault(); const t = habit[g.id]?.trim(); if (!t) return; await call("habit.add", { goalId: g.id, text: t }); setHabit({ ...habit, [g.id]: "" }); goals.reload(); }}><input value={habit[g.id] ?? ""} onChange={(e) => setHabit({ ...habit, [g.id]: e.target.value })} placeholder="e.g. Go for a 10-minute walk" aria-label="Add replacement habit" className={inputCls} /><Button type="submit">Add</Button></form>
          </GlassPanel>
        ))}
      </div>
    </div>
  );
}

export function Triggers() {
  const goals = useGoals();
  const list = useAsync(() => call<{ id: number; at: string; intensity: number; situation: string; emotion: string; trigger: string; response: string; outcome: string; reflection: string }[]>("trigger.list", {}), []);
  const blank = { goalId: null as number | null, situation: "", emotion: "", trigger: "", intensity: 5, response: "", outcome: "", reflection: "" };
  const [f, setF] = useState(blank);
  const F = (k: keyof typeof blank, label: string, area = false) => area
    ? <label className="block text-xs text-ivory/60">{label}<textarea value={f[k] as string} onChange={(e) => setF({ ...f, [k]: e.target.value })} rows={2} className={`${inputCls} mt-1`} /></label>
    : <label className="block text-xs text-ivory/60">{label}<input value={f[k] as string} onChange={(e) => setF({ ...f, [k]: e.target.value })} className={`${inputCls} mt-1`} /></label>;
  return (
    <div className="grid gap-5 lg:grid-cols-[24rem_1fr]">
      <GlassPanel className="h-fit p-5"><p className="meta mb-3">New entry</p>
        <form className="space-y-3" onSubmit={async (e) => { e.preventDefault(); await call("trigger.add", f); setF(blank); list.reload(); }}>
          {goals.data && goals.data.length > 0 && <select value={f.goalId ?? ""} onChange={(e) => setF({ ...f, goalId: e.target.value ? Number(e.target.value) : null })} aria-label="Goal" className={inputCls}><option value="">No specific goal</option>{goals.data.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select>}
          {F("situation", "Situation")}{F("emotion", "Emotional state")}{F("trigger", "Trigger")}
          <label className="block text-xs text-ivory/60">Urge intensity: {f.intensity}/10<input type="range" min={0} max={10} value={f.intensity} onChange={(e) => setF({ ...f, intensity: Number(e.target.value) })} className="mt-1 w-full" /></label>
          {F("response", "What I did")}{F("outcome", "Outcome")}{F("reflection", "Reflection", true)}
          <Button type="submit" variant="primary">Save entry</Button></form></GlassPanel>
      <div className="space-y-3"><ErrorNote error={list.error} />
        {list.data?.length === 0 && <GlassPanel className="p-5 text-sm text-ivory/70"><p className="meta mb-1">How to use this journal</p><p>Record a moment when you felt a pull: what was happening, what you felt, what set it off, what you did and how it turned out. After a week or two the Overview shows your most common triggers and feelings. Urge sessions you complete add entries here automatically.</p><p className="mt-2 text-xs text-ivory/50">Example: “Situation: alone in the evening. Emotion: bored, tired. Trigger: phone in bed. Response: went for a walk. Outcome: urge passed in 15 minutes.”</p></GlassPanel>}
        {list.data?.map((t) => <GlassPanel key={t.id} className="p-4 text-sm"><div className="flex justify-between"><span className="meta">{t.at.slice(0, 16)} · intensity {t.intensity}/10</span><button className="text-xs text-ivory/40 hover:text-gold" onClick={async () => { await call("trigger.delete", { id: t.id }); list.reload(); }}>delete</button></div>
          <dl className="mt-2 grid grid-cols-[7rem_1fr] gap-y-1 text-ivory/80">{([["Situation", t.situation], ["Emotion", t.emotion], ["Trigger", t.trigger], ["Response", t.response], ["Outcome", t.outcome], ["Reflection", t.reflection]] as const).filter(([, v]) => v).map(([k, v]) => <><dt key={k} className="text-ivory/45">{k}</dt><dd key={k + "v"}>{v}</dd></>)}</dl></GlassPanel>)}</div>
    </div>
  );
}

export function Support() {
  const c = useAsync(() => call<{ id: number; name: string; detail: string; role: string }[]>("contact.list"), []);
  const [f, setF] = useState({ name: "", detail: "", role: "" });
  return (
    <div className="grid max-w-4xl gap-5 lg:grid-cols-2">
      <GlassPanel className="p-5"><p className="meta mb-3">Your trusted people & resources</p>
        <form className="space-y-2" onSubmit={async (e) => { e.preventDefault(); await call("contact.add", f); setF({ name: "", detail: "", role: "" }); c.reload(); }}>
          <input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Name (friend, mentor, counsellor, group)" aria-label="Contact name" className={inputCls} />
          <input value={f.detail} onChange={(e) => setF({ ...f, detail: e.target.value })} placeholder="Phone / how to reach them" aria-label="Contact detail" className={inputCls} />
          <input value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })} placeholder="Role (e.g. accountability partner)" aria-label="Role" className={inputCls} />
          <Button type="submit" disabled={!f.name.trim()}>Add</Button></form>
        <ul className="mt-4 space-y-2 text-sm">{c.data?.map((x) => <li key={x.id} className="flex justify-between"><span>{x.name} <span className="text-ivory/50">{x.role && `· ${x.role}`} {x.detail && `· ${x.detail}`}</span></span><button className="text-ivory/40 hover:text-gold" aria-label="Remove" onClick={async () => { await call("contact.delete", { id: x.id }); c.reload(); }}>×</button></li>)}</ul></GlassPanel>
      <GlassPanel className="p-5 text-sm leading-relaxed text-ivory/75"><p className="meta mb-3">Please read</p>
        <p>This app supports reflection and practical habits. It is <strong>not</strong> medical or psychological treatment, and prayer alone is not a substitute for professional help with serious addiction, depression, anxiety or trauma.</p>
        <p className="mt-3">Stopping alcohol, opioids or benzodiazepines suddenly can be medically dangerous — speak to a doctor first. If you are thinking about harming yourself, contact your local emergency number or a crisis service right now, and tell someone near you.</p>
        <p className="mt-3">Seeking a counsellor, doctor or support group is a sign of wisdom. Struggle and relapse do not mean God has abandoned you.</p>
        <p className="meta mb-2 mt-5">Where to find help</p><ul className="space-y-2 text-xs">{HELP.map((h) => <li key={h.name}><strong className="text-ivory">{h.name}</strong><br />{h.detail}</li>)}</ul></GlassPanel>
    </div>
  );
}
