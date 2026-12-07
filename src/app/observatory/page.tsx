"use client";
import { useState } from "react";
import { ChatPanel } from "@/components/ai/ChatPanel";
import { Passage } from "@/components/scripture/Passage";
import { GlassPanel, PageHeader, Tabs } from "@/components/ui";
import { TOPICS } from "@/features/observatory/topics";

type Tab = "foundation" | "history" | "traditions" | "scholarship" | "debates" | "reflect" | "ai";

export default function Observatory() {
  const [id, setId] = useState(TOPICS[0].id);
  const [tab, setTab] = useState<Tab>("foundation");
  const t = TOPICS.find((x) => x.id === id)!;
  return (
    <>
      <PageHeader title="Spiritual Realm Observatory" meta="Biblical teaching · history · traditions · debates" subtitle="A rigorous, even-handed study space. It never claims contact with the spiritual realm or certainty about personal experiences." />
      <p className="mb-5 max-w-3xl rounded-md border border-line/10 bg-charcoal/40 px-4 py-2 text-xs text-ivory/60">Overviews are editorial summaries written for this app as starting points; they name traditions rather than quoting sources. Verify against primary texts and scholarship. Scripture text below comes from your own imported translation.</p>
      <div className="grid gap-6 lg:grid-cols-[14rem_1fr]">
        <nav aria-label="Topics"><ul className="space-y-0.5">{TOPICS.map((x) => <li key={x.id}><button onClick={() => { setId(x.id); setTab("foundation"); }} className={`w-full rounded-md px-3 py-1.5 text-left text-sm ${x.id === id ? "bg-charcoal text-gold" : "text-ivory/70 hover:bg-charcoal/50"}`}>{x.title}</button></li>)}</ul></nav>
        <div className="min-w-0">
          <h2 className="font-serif text-3xl">{t.title}</h2><p className="mt-1 text-sm text-ivory/65">{t.summary}</p>
          <div className="mt-4"><Tabs tabs={[{ id: "foundation", label: "Scriptural foundation" }, { id: "history", label: "Historical" }, { id: "traditions", label: "Traditions" }, { id: "scholarship", label: "Academic" }, { id: "debates", label: "Debates" }, { id: "reflect", label: "Reflection" }, { id: "ai", label: "Ask the Scholar" }]} value={tab} onChange={setTab} /></div>
          {tab === "foundation" && <div className="grid max-w-3xl gap-3">{t.refs.map((r) => <Passage key={r} refStr={r} compact />)}</div>}
          {tab === "history" && <p className="max-w-2xl text-sm leading-relaxed text-ivory/80">{t.historical}</p>}
          {tab === "traditions" && <div className="grid max-w-4xl gap-3 md:grid-cols-2">{t.perspectives.map((p) => <GlassPanel key={p.tradition} className="p-4"><p className="meta mb-1">{p.tradition}</p><p className="text-sm text-ivory/80">{p.view}</p></GlassPanel>)}</div>}
          {tab === "scholarship" && <p className="max-w-2xl text-sm leading-relaxed text-ivory/80">{t.scholarship}</p>}
          {tab === "debates" && <div className="max-w-3xl space-y-4">{t.debates.map((d) => <GlassPanel key={d.question} className="p-4"><h3 className="font-serif text-lg">{d.question}</h3><ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ivory/75">{d.positions.map((p) => <li key={p}>{p}</li>)}</ul></GlassPanel>)}</div>}
          {tab === "reflect" && <ul className="max-w-2xl list-disc space-y-2 pl-5 text-sm text-ivory/80">{t.reflection.map((q) => <li key={q}>{q}</li>)}</ul>}
          {tab === "ai" && <div className="h-[30rem] max-w-3xl"><ChatPanel key={t.id} scope="observatory" scopeKey={t.id} profile="scholar" profiles={["scholar", "companion", "discernment"]} context={`Topic: ${t.title}. Key Scripture references: ${t.refs.join("; ")}. Remind the user where claims are interpretive.`} contextLabel={`topic: ${t.title}`} quick={[`Compare how traditions understand ${t.title.toLowerCase()}`, "Where do scholars disagree?", "What does the Bible not say here?"]} className="h-full" /></div>}
        </div>
      </div>
    </>
  );
}
