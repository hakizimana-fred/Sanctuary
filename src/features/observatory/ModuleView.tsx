"use client";
import { ArrowRight, Network } from "lucide-react";
import { useState } from "react";
import { ChatPanel } from "@/components/ai/ChatPanel";
import { GlassPanel, Markdown, Tabs } from "@/components/ui";
import { KnowledgeGraph } from "./KnowledgeGraph";
import { SectionView } from "./SectionView";
import { TopicView } from "./TopicView";
import { MODULES, moduleById, topicsOf } from "./modules";
import type { ObsModule } from "./types";

type Tab = "overview" | "graph" | "tutor";

export function ModuleView({ m, section, onOpen }: { m: ObsModule; section?: string; onOpen: (module: string, section?: string) => void }) {
  const [tab, setTab] = useState<Tab>("overview");
  const [topicId, setTopicId] = useState<string | null>(null);
  const deep = m.deep;
  const topics = topicsOf(m);
  const sec = deep?.sections.find((s) => s.id === section);
  const style = { ["--hue" as string]: m.hue };

  if (deep && sec) {
    return (
      <div className="grid gap-6 lg:grid-cols-[15rem_1fr]" style={style}>
        <nav aria-label={`${m.title} sections`} className="lg:sticky lg:top-4 lg:self-start">
          <button onClick={() => onOpen(m.id)} className="mb-2 text-xs text-ivory/55 hover:text-gold">← {m.title} overview</button>
          <ol className="space-y-0.5">{deep.sections.map((s, i) => <li key={s.id}><button onClick={() => onOpen(m.id, s.id)} aria-current={s.id === sec.id} className={`flex w-full gap-2 rounded-md px-3 py-1.5 text-left text-sm ${s.id === sec.id ? "bg-charcoal text-gold" : "text-ivory/70 hover:bg-charcoal/50"}`}><span className="font-mono text-xs text-ivory/35">{i + 1}</span>{s.title}</button></li>)}</ol>
        </nav>
        <SectionView key={`${m.id}/${sec.id}`} m={m} s={sec} onOpen={onOpen} />
      </div>
    );
  }

  const active = topics.find((t) => t.id === topicId) ?? topics[0];
  const intro = deep?.introduction ?? (active ? `${active.summary}\n\n${active.historical}` : "");
  return (
    <div style={style}>
      <div className="mb-5 flex flex-wrap items-start gap-4">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border" style={{ borderColor: "rgb(var(--hue) / .5)", background: "rgb(var(--hue) / .12)", color: "rgb(var(--hue))" }}><m.icon className="h-7 w-7" aria-hidden /></span>
        <div className="min-w-0 flex-1"><p className="meta">{deep ? "Deep module" : "Overview module"} · {deep ? `${deep.sections.length} sections` : `${topics.length} topic${topics.length > 1 ? "s" : ""}`}</p><h2 className="font-serif text-4xl">{m.title}</h2><p className="mt-1 text-sm text-ivory/65">{m.tagline}</p></div>
      </div>
      <Tabs tabs={[{ id: "overview", label: "Overview" }, { id: "graph", label: "Knowledge graph" }, { id: "tutor", label: "AI research" }]} value={tab} onChange={setTab} />

      {tab === "overview" && (
        <div className="space-y-6">
          <div className="max-w-3xl"><Markdown text={intro} className="text-[0.95rem] leading-relaxed text-ivory/85" /></div>
          {deep && (
            <>
              <GlassPanel className="max-w-3xl border-l-2 p-4" ><p className="meta mb-2" style={{ color: "rgb(var(--hue))" }}>{deep.stance.title}</p><ul className="list-disc space-y-1.5 pl-5 text-sm text-ivory/80">{deep.stance.points.map((p) => <li key={p}>{p}</li>)}</ul></GlassPanel>
              <div>
                <p className="meta mb-3">Topic catalog</p>
                <div className="grid gap-3 md:grid-cols-2">
                  {deep.sections.map((s, i) => (
                    <button key={s.id} onClick={() => onOpen(m.id, s.id)} className="group glass rounded-xl p-4 text-left transition-colors hover:border-gold/40">
                      <p className="font-mono text-xs text-ivory/35">{String(i + 1).padStart(2, "0")} · {s.articles.length} articles · {s.scripture.length} passages · {s.references.length} sources</p>
                      <h3 className="mt-1 font-serif text-xl group-hover:text-gold">{s.title}</h3>
                      <p className="mt-1 text-sm text-ivory/60">{s.kicker}</p>
                      <ul className="mt-2 flex flex-wrap gap-1.5">{s.articles.map((a) => <li key={a.id} className="rounded-full border border-line/15 px-2 py-0.5 text-[11px] text-ivory/55">{a.title}</li>)}</ul>
                      <p className="mt-3 flex items-center gap-1 text-xs text-gold">Begin <ArrowRight className="h-3 w-3" aria-hidden /></p>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
          {!deep && active && (
            <div>
              {topics.length > 1 && <div className="mb-3 flex gap-2">{topics.map((t) => <button key={t.id} onClick={() => setTopicId(t.id)} className={`rounded-full border px-3 py-1 text-sm ${t.id === active.id ? "border-gold/50 text-gold" : "border-line/20 text-ivory/65"}`}>{t.title}</button>)}</div>}
              <TopicView key={active.id} t={active} />
            </div>
          )}
          <div><p className="meta mb-2">Related modules</p><div className="flex flex-wrap gap-2">{m.related.map((id) => { const r = moduleById(id)!; return <button key={id} onClick={() => onOpen(id)} className="flex items-center gap-2 rounded-full border border-line/20 px-3 py-1.5 text-sm hover:border-gold/50"><r.icon className="h-3.5 w-3.5" style={{ color: `rgb(${r.hue})` }} aria-hidden />{r.title}</button>; })}</div></div>
        </div>
      )}

      {tab === "graph" && <KnowledgeGraph key={m.id} initial={`m:${m.id}`} onOpen={(g) => { onOpen(g.module, g.section); setTab("overview"); }} />}

      {tab === "tutor" && (
        <div className="h-[34rem] max-w-3xl">
          <ChatPanel key={m.id} scope="observatory" scopeKey={`module:${m.id}`} profile={m.id === "witchcraft" ? "discernment" : "scholar"} profiles={["scholar", "companion", "discernment"]}
            context={deep ? `${deep.tutorRules}\n\nModule: ${m.title}. Sections: ${deep.sections.map((s) => `${s.title} (${s.kicker})`).join("; ")}.` : `Module: ${m.title}. Topics: ${topics.map((t) => `${t.title} — ${t.summary} Key Scripture: ${t.refs.join("; ")}`).join(" | ")}. Remind the user where claims are interpretive.`}
            contextLabel={`module: ${m.title}`} suggestions={deep?.tutorQuestions ?? [`Compare how traditions understand ${m.title.toLowerCase()}`, "Where do scholars disagree?", "What does the Bible not say here?"]} className="h-full" />
        </div>
      )}
      {tab !== "graph" && <p className="mt-6 flex items-center gap-1.5 text-xs text-ivory/40"><Network className="h-3 w-3" aria-hidden />{MODULES.length} modules linked in the local knowledge graph.</p>}
    </div>
  );
}
