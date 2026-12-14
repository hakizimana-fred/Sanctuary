"use client";
import { ChatPanel } from "@/components/ai/ChatPanel";
import { GlassPanel, Markdown, Tabs } from "@/components/ui";
import { KnowledgeGraph } from "./KnowledgeGraph";
import { SectionView } from "./SectionView";
import { TopicView } from "./TopicView";
import { moduleById, topicsOf } from "./modules";
import type { ObsModule } from "./types";

/** Right-hand pane for a module: same heading + tab-strip structure as the original Observatory. */
export function ModulePane({ m, sub, onOpen }: { m: ObsModule; sub?: string; onOpen: (module: string, sub?: string) => void }) {
  const deep = m.deep;
  const topics = topicsOf(m);

  if (!deep) {
    const t = topics.find((x) => x.id === sub) ?? topics[0];
    return (
      <div className="min-w-0">
        <h2 className="font-serif text-3xl">{t.title}</h2><p className="mt-1 text-sm text-ivory/65">{t.summary}</p>
        <TopicView key={t.id} t={t} />
        <Related m={m} onOpen={onOpen} />
      </div>
    );
  }

  const tab = sub ?? "intro";
  const sec = deep.sections.find((s) => s.id === tab);
  const tabs = [{ id: "intro", label: "Introduction" }, ...deep.sections.map((s) => ({ id: s.id, label: s.title })), { id: "connections", label: "Connections" }, { id: "ai", label: "Ask the Scholar" }];
  return (
    <div className="min-w-0">
      <h2 className="font-serif text-3xl">{m.title}</h2><p className="mt-1 text-sm text-ivory/65">{m.tagline}</p>
      <div className="mt-4"><Tabs tabs={tabs} value={tab} onChange={(t) => onOpen(m.id, t)} /></div>
      {tab === "intro" && (
        <div className="max-w-3xl space-y-5">
          <Markdown text={deep.introduction} className="text-sm leading-relaxed text-ivory/80" />
          <GlassPanel className="p-4"><p className="meta mb-2">{deep.stance.title}</p><ul className="list-disc space-y-1.5 pl-5 text-sm text-ivory/75">{deep.stance.points.map((p) => <li key={p}>{p}</li>)}</ul></GlassPanel>
          <div><p className="meta mb-2">Sections</p><ol className="space-y-1">{deep.sections.map((s, i) => <li key={s.id}><button onClick={() => onOpen(m.id, s.id)} className="flex w-full items-baseline gap-3 rounded-md px-3 py-2 text-left hover:bg-charcoal/50"><span className="font-mono text-xs text-ivory/35">{i + 1}</span><span><span className="font-serif text-lg text-ivory">{s.title}</span><span className="block text-sm text-ivory/60">{s.kicker} · {s.articles.length} articles</span></span></button></li>)}</ol></div>
        </div>
      )}
      {sec && <SectionView key={`${m.id}/${sec.id}`} m={m} s={sec} onOpen={(mod, s) => onOpen(mod, s)} />}
      {tab === "connections" && <KnowledgeGraph key={m.id} initial={`m:${m.id}`} onOpen={(g) => onOpen(g.module, g.section)} />}
      {tab === "ai" && <div className="h-[30rem] max-w-3xl"><ChatPanel key={m.id} scope="observatory" scopeKey={`module:${m.id}`} profile={m.id === "witchcraft" ? "discernment" : "scholar"} profiles={["scholar", "companion", "discernment"]} context={`${deep.tutorRules}\n\nModule: ${m.title}. Sections: ${deep.sections.map((s) => `${s.title} (${s.kicker})`).join("; ")}.`} contextLabel={`module: ${m.title}`} suggestions={deep.tutorQuestions} quick={deep.tutorQuestions.slice(0, 3)} className="h-full" /></div>}
      <Related m={m} onOpen={onOpen} />
    </div>
  );
}

function Related({ m, onOpen }: { m: ObsModule; onOpen: (module: string) => void }) {
  return <p className="mt-8 max-w-3xl text-xs text-ivory/50"><span className="meta mr-2">Related</span>{m.related.map((id, i) => <span key={id}>{i > 0 && " · "}<button onClick={() => onOpen(id)} className="hover:text-gold">{moduleById(id)!.title}</button></span>)}</p>;
}
