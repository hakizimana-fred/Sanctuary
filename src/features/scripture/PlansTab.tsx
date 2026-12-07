"use client";
import { CalendarCheck } from "lucide-react";
import { useState } from "react";
import { BOOKS } from "@shared/bible";
import { Button, EmptyState, GlassPanel } from "@/components/ui";
import { call } from "@/lib/rpc";
import { useAsync } from "@/lib/useAsync";

interface Plan { id: number; name: string; startDate: string; days: { book: number; chapter: number }[][]; done: number[] }

export function PlansTab({ open }: { open: (b: number, c: number) => void }) {
  const plans = useAsync(() => call<Plan[]>("plan.list"), []);
  const templates = useAsync(() => call<{ id: string; name: string; days: number }[]>("plan.templates"), []);
  const recent = useAsync(() => call<{ book: number; chapter: number; readAt: string }[]>("history.recent", { limit: 8 }), []);
  const [openPlan, setOpenPlan] = useState<number | null>(null);
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="space-y-4">
        <p className="meta">Start a reading plan</p>
        <div className="flex flex-wrap gap-2">{templates.data?.map((t) => <Button key={t.id} onClick={async () => { await call("plan.create", { template: t.id }); plans.reload(); }}>{t.name}</Button>)}</div>
        {plans.data?.length === 0 && <EmptyState icon={CalendarCheck} title="No reading plans yet">Plans split chapters evenly across days. Progress is only recorded when you tick a day.</EmptyState>}
        {plans.data?.map((p) => {
          const next = p.days.findIndex((_, i) => !p.done.includes(i));
          return (
            <GlassPanel key={p.id} className="p-4">
              <div className="flex items-center justify-between"><h3 className="font-serif text-lg">{p.name}</h3><button className="text-xs text-ivory/40 hover:text-gold" onClick={async () => { await call("plan.delete", { id: p.id }); plans.reload(); }}>delete</button></div>
              <p className="mt-1 text-xs text-ivory/55">{p.done.length} of {p.days.length} days complete</p>
              <div className="mt-2 h-1 rounded bg-charcoal"><div className="h-1 rounded bg-gold/70" style={{ width: `${(p.done.length / p.days.length) * 100}%` }} /></div>
              {next >= 0 && <div className="mt-3 text-sm"><span className="meta">Next · day {next + 1}</span><div className="mt-1 flex flex-wrap gap-2">{p.days[next].map((c) => <button key={`${c.book}.${c.chapter}`} onClick={() => open(c.book, c.chapter)} className="text-gold hover:underline">{BOOKS[c.book - 1].name} {c.chapter}</button>)}</div>
                <Button className="mt-2" onClick={async () => { await call("plan.toggle", { planId: p.id, day: next }); plans.reload(); }}>Mark day {next + 1} done</Button></div>}
              <button className="mt-3 text-xs text-ivory/50 hover:text-gold" onClick={() => setOpenPlan(openPlan === p.id ? null : p.id)}>{openPlan === p.id ? "Hide days" : "Show all days"}</button>
              {openPlan === p.id && <ul className="mt-2 max-h-64 space-y-1 overflow-y-auto text-xs">{p.days.map((d, i) => <li key={i} className="flex items-center gap-2"><input type="checkbox" checked={p.done.includes(i)} aria-label={`Day ${i + 1} done`} onChange={async () => { await call("plan.toggle", { planId: p.id, day: i }); plans.reload(); }} className="accent-[rgb(var(--gold))]" /><span className="w-12 font-mono text-bronze">Day {i + 1}</span><span>{d.map((c) => `${BOOKS[c.book - 1].name} ${c.chapter}`).join(", ")}</span></li>)}</ul>}
            </GlassPanel>
          );
        })}
      </div>
      <div><p className="meta mb-3">Recently read</p>
        {recent.data?.length === 0 ? <p className="text-sm text-ivory/55">Use “Mark read” in the reader to build your reading history.</p> :
          <ul className="space-y-1 text-sm">{recent.data?.map((r) => <li key={`${r.book}.${r.chapter}`}><button className="text-gold hover:underline" onClick={() => open(r.book, r.chapter)}>{BOOKS[r.book - 1].name} {r.chapter}</button> <span className="text-xs text-ivory/40">{r.readAt.slice(0, 10)}</span></li>)}</ul>}
      </div>
    </div>
  );
}
