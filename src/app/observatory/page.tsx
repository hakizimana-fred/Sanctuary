"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/ui";
import { KnowledgeGraph } from "@/features/observatory/KnowledgeGraph";
import { ModuleLayout } from "@/features/observatory/ModuleLayout";
import { deepProps, topicProps } from "@/features/observatory/panels";
import { MODULES, moduleById, searchObservatory, topicsOf } from "@/features/observatory/modules";

/** Location lives in the URL hash (#module/sub, #graph) so deep links and back/forward work in the static export. */
type Loc = { graph: true; focus?: string } | { graph?: false; id: string; sub?: string };
const parse = (h: string): Loc => {
  const [a, b] = h.replace(/^#/, "").split("/");
  if (a === "graph") return { graph: true, focus: b && moduleById(b) ? `m:${b}` : undefined };
  return a && moduleById(a) ? { id: a, sub: b || undefined } : { id: MODULES[0].id };
};

export default function Observatory() {
  const [loc, setLoc] = useState<Loc>({ id: MODULES[0].id });
  const [q, setQ] = useState("");
  useEffect(() => { const sync = () => setLoc(parse(window.location.hash)); sync(); window.addEventListener("hashchange", sync); return () => window.removeEventListener("hashchange", sync); }, []);
  const go = useCallback((module: string, sub?: string) => { window.location.hash = sub ? `${module}/${sub}` : module; }, []);
  const hits = useMemo(() => searchObservatory(q), [q]);
  const m = loc.graph ? undefined : moduleById(loc.id);
  const btn = (on: boolean) => `w-full rounded-md px-3 py-1.5 text-left text-sm ${on ? "bg-charcoal text-gold" : "text-ivory/70 hover:bg-charcoal/50"}`;

  return (
    <>
      <PageHeader title="Spiritual Realm Observatory" meta="Biblical teaching · history · traditions · debates" subtitle="A rigorous, even-handed study space. It never claims contact with the spiritual realm or certainty about personal experiences." />
      <p className="mb-5 max-w-3xl rounded-md border border-line/10 bg-charcoal/40 px-4 py-2 text-xs text-ivory/60">Overviews are editorial summaries written for this app as starting points; they name traditions and cite published sources rather than quoting them. Verify against primary texts and scholarship. Scripture text below comes from your own imported translation.</p>
      <div className="grid gap-6 lg:grid-cols-[14rem_1fr]">
        <nav aria-label="Topics">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search…" aria-label="Search the Observatory" className="mb-2 w-full rounded-md border border-line/20 bg-charcoal/70 px-3 py-1.5 text-sm placeholder:text-ivory/35" />
          {q.trim().length > 1 ? (
            <ul className="space-y-1">{hits.length === 0 && <li className="px-3 text-xs text-ivory/50">No matches.</li>}{hits.map((h, i) => <li key={i}><button onClick={() => { setQ(""); go(h.module, h.section); }} className="w-full rounded-md px-3 py-1.5 text-left hover:bg-charcoal/50"><span className="block text-sm text-ivory/80">{h.title}</span><span className="block truncate text-[11px] text-ivory/45">{h.kind}</span></button></li>)}</ul>
          ) : (
            <ul className="space-y-0.5">
              {MODULES.map((x) => {
                const active = !loc.graph && loc.id === x.id; const topics = topicsOf(x);
                return (
                  <li key={x.id}>
                    <button onClick={() => go(x.id)} className={btn(active && (!loc.sub || !topics.slice(1).some((t) => t.id === loc.sub)))}>{x.title}</button>
                    {active && topics.length > 1 && <ul className="ml-3 border-l border-line/10 pl-2">{topics.slice(1).map((t) => <li key={t.id}><button onClick={() => go(x.id, t.id)} className={btn(loc.sub === t.id)}>{t.title}</button></li>)}</ul>}
                  </li>
                );
              })}
              <li className="pt-2"><button onClick={() => { window.location.hash = "graph"; }} className={btn(!!loc.graph)}>Knowledge graph</button></li>
            </ul>
          )}
        </nav>
        {loc.graph ? <div className="min-w-0"><h2 className="font-serif text-3xl">Knowledge graph</h2><p className="mb-4 mt-1 text-sm text-ivory/65">Concepts, doctrines, passages, sources and modules, and how they connect.</p><KnowledgeGraph key={loc.focus} initial={loc.focus ?? "m:wisdom"} onOpen={(g) => go(g.module)} /></div> : m && <Subject m={m} sub={loc.sub} go={go} />}
      </div>
    </>
  );
}

function Subject({ m, sub, go }: { m: NonNullable<ReturnType<typeof moduleById>>; sub?: string; go: (module: string, sub?: string) => void }) {
  const topics = topicsOf(m);
  const t = !m.deep ? topics.find((x) => x.id === sub) ?? topics[0] : undefined;
  const props = t ? topicProps(t) : deepProps(m);
  return (
    <ModuleLayout key={props.id} {...props} footer={
      <p className="mt-8 max-w-3xl text-xs text-ivory/50"><span className="meta mr-2">Related</span>{m.related.map((id, i) => <span key={id}>{i > 0 && " · "}<button onClick={() => go(id)} className="hover:text-gold">{moduleById(id)!.title}</button></span>)}<span> · </span><button onClick={() => { window.location.hash = `graph/${m.id}`; }} className="hover:text-gold">View in knowledge graph</button></p>} />
  );
}
