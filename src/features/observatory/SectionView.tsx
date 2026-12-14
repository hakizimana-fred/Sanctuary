"use client";
import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { ChatPanel } from "@/components/ai/ChatPanel";
import { GlassPanel, Markdown, Tabs } from "@/components/ui";
import { ScriptureChips } from "./ScriptureChips";
import { moduleById } from "./modules";
import type { Lens, ObsModule, Section, SourceRef } from "./types";

type Tab = "study" | "scripture" | "context" | "sources" | "research" | "ai";

const LENS: Record<Lens, { label: string; cls: string }> = {
  text: { label: "Text", cls: "border-gold/40 text-gold" },
  history: { label: "History", cls: "border-bronze/50 text-bronze" },
  theology: { label: "Theology", cls: "border-[rgb(150_175_205)]/50 text-[rgb(150_175_205)]" },
  scholarship: { label: "Scholarship", cls: "border-[rgb(160_150_190)]/50 text-[rgb(160_150_190)]" },
  pastoral: { label: "Pastoral", cls: "border-[rgb(130_166_118)]/50 text-[rgb(130_166_118)]" },
};
const ACCESS: Record<NonNullable<SourceRef["access"]>, string> = { "public-domain": "Public domain / open", "in-library": "In your Library", published: "Published work" };
const KIND: Record<SourceRef["kind"], string> = { primary: "Primary", scholarship: "Scholarship", "church-document": "Church document", reference: "Reference" };

/** Builds the supplemental context given to the local model: module rules, section synopsis, and passages. */
export function sectionContext(m: ObsModule, s: Section): string {
  const digest = s.articles.map((a) => `- [${LENS[a.lens].label}] ${a.title}: ${a.body.replace(/[\n*_#>]/g, " ").slice(0, 260)}…`).join("\n");
  return `${m.deep!.tutorRules}\n\nModule: ${m.title}. Section: ${s.title} — ${s.kicker}.\nIntro: ${s.intro.replace(/[*_]/g, "")}\nKey Scripture: ${s.scripture.map((x) => x.ref).join("; ")}\nSection synopsis (app-written, verify against sources):\n${digest}\nWhen you cite scholarship, only name works from this list or ones you are certain exist: ${s.references.map((r) => r.cite.split(/[(,]/)[0]).join("; ")}.`;
}

export function SectionView({ m, s, onOpen }: { m: ObsModule; s: Section; onOpen: (module: string, section?: string) => void }) {
  const [tab, setTab] = useState<Tab>("study");
  const [openArt, setOpenArt] = useState<Set<string>>(new Set([s.articles[0]?.id]));
  const toggle = (id: string) => setOpenArt((o) => { const n = new Set(o); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  return (
    <div className="min-w-0">
      <p className="meta">{m.title} · section</p>
      <h2 className="font-serif text-3xl">{s.title}</h2>
      <p className="mt-1 text-sm text-ivory/60">{s.kicker}</p>
      <div className="mt-4"><Tabs tabs={[{ id: "study", label: "Study" }, { id: "scripture", label: `Scripture (${s.scripture.length})` }, { id: "context", label: "Context & traditions" }, { id: "sources", label: `Sources (${s.references.length})` }, { id: "research", label: "Research & related" }, { id: "ai", label: "AI tutor" }]} value={tab} onChange={setTab} /></div>

      {tab === "study" && (
        <div className="max-w-3xl space-y-5">
          <Markdown text={s.intro} className="text-[0.95rem] leading-relaxed text-ivory/85" />
          <GlassPanel className="p-4"><p className="meta mb-2">Learning objectives</p><ul className="list-disc space-y-1 pl-5 text-sm text-ivory/80">{s.objectives.map((o) => <li key={o}>{o}</li>)}</ul></GlassPanel>
          <div className="space-y-2">
            {s.articles.map((a, i) => (
              <GlassPanel key={a.id} className="overflow-hidden">
                <button onClick={() => toggle(a.id)} aria-expanded={openArt.has(a.id)} className="flex w-full items-center gap-3 px-4 py-3 text-left">
                  <span className="font-mono text-xs text-ivory/35">{String(i + 1).padStart(2, "0")}</span>
                  <span className="flex-1 font-serif text-lg">{a.title}</span>
                  <span className={`rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-wider ${LENS[a.lens].cls}`}>{LENS[a.lens].label}</span>
                  <ChevronDown className={`h-4 w-4 text-ivory/50 transition-transform ${openArt.has(a.id) ? "rotate-180" : ""}`} aria-hidden />
                </button>
                {openArt.has(a.id) && <div className="border-t border-line/10 px-4 py-4"><Markdown text={a.body} className="text-sm leading-relaxed text-ivory/85" /></div>}
              </GlassPanel>
            ))}
          </div>
          {s.glossary && <GlassPanel className="p-4"><p className="meta mb-2">Glossary</p><dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">{s.glossary.map((g) => <div key={g.term} className="contents"><dt className="font-mono text-xs text-gold">{g.term}</dt><dd className="text-ivory/75">{g.def}</dd></div>)}</dl></GlassPanel>}
        </div>
      )}

      {tab === "scripture" && <div className="space-y-3"><p className="max-w-2xl text-sm text-ivory/60">Select a reference to read it in your imported translation. Notes are editorial.</p><ScriptureChips items={s.scripture} /></div>}

      {tab === "context" && (
        <div className="max-w-4xl space-y-5">
          <GlassPanel className="p-4"><p className="meta mb-2">Historical context</p><p className="text-sm leading-relaxed text-ivory/80">{s.historical}</p></GlassPanel>
          <div><p className="meta mb-2">Theological interpretations</p><div className="grid gap-3 md:grid-cols-2">{s.interpretations.map((p) => <GlassPanel key={p.tradition} className="p-4"><p className="meta mb-1">{p.tradition}</p><p className="text-sm text-ivory/80">{p.view}</p></GlassPanel>)}</div></div>
          <p className="text-xs text-ivory/45">Traditions are summarised in general terms; individual theologians and congregations within each tradition differ.</p>
        </div>
      )}

      {tab === "sources" && (
        <div className="max-w-3xl space-y-3">
          <p className="rounded-md border border-line/10 bg-charcoal/40 px-4 py-2 text-xs text-ivory/60">Sources are listed so you can verify and extend this study. They are not quoted here; the editorial summaries are this app’s own. Check editions and page references yourself, and treat “Published work” items as pointers to find in a library.</p>
          <ul className="space-y-2">{s.references.map((r) => <li key={r.cite} className="rounded-lg border border-line/10 bg-obsidian/40 px-4 py-3 text-sm"><p className="text-ivory/90">{r.cite}</p><p className="mt-1 flex flex-wrap gap-2 text-[11px] text-ivory/50"><span className="rounded-full border border-line/20 px-2">{KIND[r.kind]}</span>{r.access && <span className={`rounded-full border px-2 ${r.access === "in-library" ? "border-gold/40 text-gold" : "border-line/20"}`}>{ACCESS[r.access]}</span>}{r.note && <span>{r.note}</span>}</p></li>)}</ul>
        </div>
      )}

      {tab === "research" && (
        <div className="max-w-3xl space-y-5">
          <GlassPanel className="p-4"><p className="meta mb-2">Research questions</p><ol className="list-decimal space-y-2 pl-5 text-sm text-ivory/85">{s.questions.map((q) => <li key={q}>{q}</li>)}</ol><button onClick={() => setTab("ai")} className="mt-3 text-xs text-gold hover:underline">Discuss these with the AI tutor →</button></GlassPanel>
          <div><p className="meta mb-2">Related topics</p><div className="flex flex-wrap gap-2">{s.related.map((r, i) => { const rm = moduleById(r.module); const rs = rm?.deep?.sections.find((x) => x.id === r.section); if (!rm) return null; return <button key={i} onClick={() => onOpen(r.module, r.section)} className="rounded-full border border-line/20 px-3 py-1 text-xs hover:border-gold/50 hover:text-gold">{rm.title}{rs ? ` · ${rs.title}` : ""}</button>; })}</div></div>
        </div>
      )}

      {tab === "ai" && <div className="h-[32rem] max-w-3xl"><ChatPanel key={m.id} scope="observatory" scopeKey={`module:${m.id}`} profile={m.id === "witchcraft" ? "discernment" : "scholar"} profiles={["scholar", "companion", "discernment"]} context={sectionContext(m, s)} contextLabel={`${m.title} · ${s.title}`} quick={s.questions.slice(0, 3)} suggestions={m.deep!.tutorQuestions} placeholder={`Ask about ${s.title.toLowerCase()}…`} className="h-full" /></div>}
    </div>
  );
}
