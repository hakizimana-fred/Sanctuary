"use client";
import { useState } from "react";
import { ChatPanel } from "@/components/ai/ChatPanel";
import { Passage } from "@/components/scripture/Passage";
import { GlassPanel, Tabs } from "@/components/ui";
import type { Topic } from "./topics";

type Tab = "foundation" | "history" | "traditions" | "scholarship" | "debates" | "reflect" | "ai";

/** Overview view for the original editorial topics (Heaven, Angels, Demons, …). */
export function TopicView({ t }: { t: Topic }) {
  const [tab, setTab] = useState<Tab>("foundation");
  return (
    <div className="min-w-0">
      <h3 className="font-serif text-2xl">{t.title}</h3><p className="mt-1 text-sm text-ivory/65">{t.summary}</p>
      <div className="mt-4"><Tabs tabs={[{ id: "foundation", label: "Scriptural foundation" }, { id: "history", label: "Historical" }, { id: "traditions", label: "Traditions" }, { id: "scholarship", label: "Academic" }, { id: "debates", label: "Debates" }, { id: "reflect", label: "Reflection" }, { id: "ai", label: "Ask the Scholar" }]} value={tab} onChange={setTab} /></div>
      {tab === "foundation" && <div className="grid max-w-3xl gap-3">{t.refs.map((r) => <Passage key={r} refStr={r} compact />)}</div>}
      {tab === "history" && <p className="max-w-2xl text-sm leading-relaxed text-ivory/80">{t.historical}</p>}
      {tab === "traditions" && <div className="grid max-w-4xl gap-3 md:grid-cols-2">{t.perspectives.map((p) => <GlassPanel key={p.tradition} className="p-4"><p className="meta mb-1">{p.tradition}</p><p className="text-sm text-ivory/80">{p.view}</p></GlassPanel>)}</div>}
      {tab === "scholarship" && <p className="max-w-2xl text-sm leading-relaxed text-ivory/80">{t.scholarship}</p>}
      {tab === "debates" && <div className="max-w-3xl space-y-4">{t.debates.map((d) => <GlassPanel key={d.question} className="p-4"><h4 className="font-serif text-lg">{d.question}</h4><ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ivory/75">{d.positions.map((p) => <li key={p}>{p}</li>)}</ul></GlassPanel>)}</div>}
      {tab === "reflect" && <ul className="max-w-2xl list-disc space-y-2 pl-5 text-sm text-ivory/80">{t.reflection.map((q) => <li key={q}>{q}</li>)}</ul>}
      {tab === "ai" && <div className="h-[30rem] max-w-3xl"><ChatPanel key={t.id} scope="observatory" scopeKey={t.id} profile="scholar" profiles={["scholar", "companion", "discernment"]} context={`Topic: ${t.title}. Key Scripture references: ${t.refs.join("; ")}. Remind the user where claims are interpretive.`} contextLabel={`topic: ${t.title}`} quick={[`Compare how traditions understand ${t.title.toLowerCase()}`, "Where do scholars disagree?", "What does the Bible not say here?"]} className="h-full" /></div>}
    </div>
  );
}
