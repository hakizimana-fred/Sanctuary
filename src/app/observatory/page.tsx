"use client";
import { ArrowRight, Network, Search } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/ui";
import { KnowledgeGraph } from "@/features/observatory/KnowledgeGraph";
import { ModuleView } from "@/features/observatory/ModuleView";
import { MODULES, moduleById, searchObservatory, topicsOf } from "@/features/observatory/modules";

/** Location is kept in the URL hash (#module/section, #graph) so back/forward and deep links work in the static export. */
type Loc = { view: "home" } | { view: "graph" } | { view: "module"; id: string; section?: string };
const parse = (h: string): Loc => {
  const [a, b] = h.replace(/^#/, "").split("/");
  if (a === "graph") return { view: "graph" };
  return a && moduleById(a) ? { view: "module", id: a, section: b || undefined } : { view: "home" };
};

export default function Observatory() {
  const [loc, setLoc] = useState<Loc>({ view: "home" });
  const [q, setQ] = useState("");
  useEffect(() => { const sync = () => setLoc(parse(window.location.hash)); sync(); window.addEventListener("hashchange", sync); return () => window.removeEventListener("hashchange", sync); }, []);
  const go = useCallback((module?: string, section?: string) => { window.location.hash = module ? (section ? `${module}/${section}` : module) : ""; window.scrollTo?.({ top: 0 }); }, []);
  const hits = useMemo(() => searchObservatory(q), [q]);

  const m = loc.view === "module" ? moduleById(loc.id) : undefined;
  return (
    <>
      <PageHeader title="Spiritual Realm Observatory" meta="Biblical teaching · history · traditions · debates · research"
        subtitle="A rigorous, even-handed theological research environment. It never claims contact with the spiritual realm or certainty about personal experiences."
        actions={<div className="flex gap-2"><button onClick={() => go()} className={`rounded-md px-3 py-1.5 text-sm ${loc.view === "home" ? "bg-charcoal text-gold" : "text-ivory/60 hover:text-ivory"}`}>Modules</button><button onClick={() => { window.location.hash = "graph"; }} className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm ${loc.view === "graph" ? "bg-charcoal text-gold" : "text-ivory/60 hover:text-ivory"}`}><Network className="h-3.5 w-3.5" aria-hidden />Knowledge graph</button></div>} />
      <p className="mb-5 max-w-3xl rounded-md border border-line/10 bg-charcoal/40 px-4 py-2 text-xs text-ivory/60">Overviews and articles are editorial summaries written for this app as starting points; they name traditions and cite published sources rather than quoting them. Verify against primary texts and scholarship. Scripture text comes from your own imported translation.</p>

      {loc.view === "home" && (
        <>
          <div className="relative mb-6 max-w-xl">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ivory/40" aria-hidden />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search all modules — e.g. “Endor”, “stewardship”, “fear of the Lord”" aria-label="Search the Observatory" className="w-full rounded-md border border-line/20 bg-charcoal/70 py-2 pl-9 pr-3 text-sm placeholder:text-ivory/35" />
          </div>
          {q.trim().length > 1 ? (
            <ul className="max-w-3xl space-y-2" aria-label="Search results">
              {hits.length === 0 && <li className="text-sm text-ivory/55">No matches in the Observatory’s local content.</li>}
              {hits.map((h, i) => <li key={i}><button onClick={() => { setQ(""); go(h.module, h.section); }} className="w-full rounded-lg border border-line/10 bg-obsidian/40 px-4 py-3 text-left hover:border-gold/40"><p className="flex items-center gap-2 text-sm text-ivory/90">{h.title}<span className="meta ml-auto">{h.kind}</span></p><p className="mt-1 text-xs text-ivory/55">{h.snippet}</p></button></li>)}
            </ul>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Modules">
              {MODULES.map((x) => {
                const deep = x.deep; const topics = topicsOf(x);
                return (
                  <li key={x.id}>
                    <button onClick={() => go(x.id)} className="group glass relative flex h-full w-full flex-col overflow-hidden rounded-xl p-5 text-left transition-colors hover:border-gold/40" style={{ ["--hue" as string]: x.hue }}>
                      <span aria-hidden className="pointer-events-none absolute -right-6 -top-6 h-28 w-28 rounded-full opacity-60 blur-2xl" style={{ background: "rgb(var(--hue) / .22)" }} />
                      <span className="relative flex h-11 w-11 items-center justify-center rounded-lg border" style={{ borderColor: "rgb(var(--hue) / .5)", background: "rgb(var(--hue) / .12)", color: "rgb(var(--hue))" }}><x.icon className="h-5 w-5" aria-hidden /></span>
                      <h2 className="relative mt-3 font-serif text-2xl group-hover:text-gold">{x.title}</h2>
                      <p className="relative mt-1 flex-1 text-sm text-ivory/65">{x.tagline}</p>
                      <p className="relative mt-3 text-[11px] text-ivory/45">{deep ? <><span style={{ color: "rgb(var(--hue))" }}>Deep module</span> · {deep.sections.length} sections · {deep.sections.reduce((n, s) => n + s.articles.length, 0)} articles · {deep.sections.reduce((n, s) => n + s.references.length, 0)} sources</> : <>Overview · {topics.map((t) => t.title).join(", ")}</>}</p>
                      <span className="relative mt-2 flex items-center gap-1 text-xs text-gold">Enter <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" aria-hidden /></span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

      {loc.view === "graph" && <KnowledgeGraph initial="m:wisdom" onOpen={(g) => go(g.module, g.section)} />}
      {loc.view === "module" && m && <ModuleView key={m.id} m={m} section={loc.section} onOpen={go} />}
    </>
  );
}
