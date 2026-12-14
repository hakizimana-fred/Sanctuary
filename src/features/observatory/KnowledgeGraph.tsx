"use client";
import { ArrowRight } from "lucide-react";
import { useMemo, useState } from "react";
import { Passage } from "@/components/scripture/Passage";
import { Button, GlassPanel } from "@/components/ui";
import { GRAPH_NODES, neighbors, nodeById, type GNode, type NodeKind } from "./graph";

const KIND: Record<NodeKind, { label: string; rgb: string }> = {
  module: { label: "Module", rgb: "201 169 97" },
  section: { label: "Section", rgb: "184 140 90" },
  concept: { label: "Concept", rgb: "160 150 190" },
  doctrine: { label: "Doctrine", rgb: "150 175 205" },
  scripture: { label: "Scripture", rgb: "130 166 118" },
  source: { label: "Source", rgb: "184 112 96" },
};
const W = 760, H = 600, CX = W / 2, CY = H / 2;

/** Ego-network view: the focused node, its direct links, and a faint second ring. Click to refocus. */
export function KnowledgeGraph({ initial, onOpen }: { initial: string; onOpen: (go: NonNullable<GNode["go"]>) => void }) {
  const [focus, setFocus] = useState(initial);
  const [hidden, setHidden] = useState<Set<NodeKind>>(new Set());
  const [q, setQ] = useState("");
  const f = nodeById(focus) ?? GRAPH_NODES[0];

  const layout = useMemo(() => {
    const ok = (id: string) => { const n = nodeById(id); return !!n && !hidden.has(n.kind); };
    const ring1 = neighbors(f.id).filter((n) => ok(n.id)).slice(0, 20);
    const ids1 = new Set([f.id, ...ring1.map((n) => n.id)]);
    const pos = new Map<string, { x: number; y: number; ring: 0 | 1 | 2 }>([[f.id, { x: CX, y: CY, ring: 0 }]]);
    ring1.forEach((n, i) => { const a = (i / ring1.length) * Math.PI * 2 - Math.PI / 2; pos.set(n.id, { x: CX + Math.cos(a) * 185, y: CY + Math.sin(a) * 185, ring: 1 }); });
    const ring2: { id: string; parent: string }[] = [];
    for (const n of ring1) for (const m of neighbors(n.id)) if (!ids1.has(m.id) && ok(m.id) && !ring2.some((r) => r.id === m.id)) ring2.push({ id: m.id, parent: n.id });
    const order = new Map(ring1.map((n, i) => [n.id, i]));
    const shown2 = ring2.slice(0, 22).sort((x, y) => order.get(x.parent)! - order.get(y.parent)!);
    shown2.forEach((r, i) => { const a = (i / shown2.length) * Math.PI * 2 - Math.PI / 2; pos.set(r.id, { x: CX + Math.cos(a) * 330, y: CY + Math.sin(a) * 270, ring: 2 }); });
    const lines: { a: string; b: string }[] = [];
    for (const n of ring1) lines.push({ a: f.id, b: n.id });
    for (const r of shown2) lines.push({ a: r.parent, b: r.id });
    return { pos, lines, ring1 };
  }, [f.id, hidden]);

  const results = q.trim().length > 1 ? GRAPH_NODES.filter((n) => (n.label + " " + n.desc).toLowerCase().includes(q.toLowerCase())).slice(0, 8) : [];
  const toggle = (k: NodeKind) => setHidden((h) => { const s = new Set(h); if (s.has(k)) s.delete(k); else s.add(k); return s; });
  const color = (k: NodeKind) => `rgb(${KIND[k].rgb})`;

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_20rem]">
      <div className="min-w-0">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <div className="relative">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a concept, passage or source…" aria-label="Find in graph" className="w-64 rounded-md border border-line/20 bg-charcoal/70 px-3 py-1.5 text-sm placeholder:text-ivory/35" />
            {results.length > 0 && <ul className="absolute z-10 mt-1 w-72 rounded-md border border-line/20 bg-obsidian p-1 shadow-lg">{results.map((n) => <li key={n.id}><button onClick={() => { setFocus(n.id); setQ(""); }} className="flex w-full items-center gap-2 rounded px-2 py-1 text-left text-sm hover:bg-charcoal"><span className="h-2 w-2 rounded-full" style={{ background: color(n.kind) }} />{n.label}<span className="meta ml-auto">{KIND[n.kind].label}</span></button></li>)}</ul>}
          </div>
          {(Object.keys(KIND) as NodeKind[]).map((k) => (
            <button key={k} onClick={() => toggle(k)} aria-pressed={!hidden.has(k)} className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs ${hidden.has(k) ? "border-line/10 text-ivory/35" : "border-line/25 text-ivory/80"}`}>
              <span className="h-2 w-2 rounded-full" style={{ background: hidden.has(k) ? "transparent" : color(k), border: `1px solid ${color(k)}` }} />{KIND[k].label}
            </button>
          ))}
        </div>
        <GlassPanel className="overflow-hidden p-0">
          <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`Knowledge graph centred on ${f.label}`} className="h-auto w-full">
            {layout.lines.map((l, i) => { const a = layout.pos.get(l.a)!, b = layout.pos.get(l.b)!; return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="rgb(201 169 97)" strokeOpacity={b.ring === 2 ? 0.12 : 0.3} strokeWidth={1} />; })}
            {[...layout.pos.entries()].map(([id, p]) => {
              const n = nodeById(id)!; const r = p.ring === 0 ? 30 : p.ring === 1 ? 20 : 12;
              const label = n.label.length > 22 ? n.label.slice(0, 21) + "…" : n.label;
              return (
                <g key={id} role="button" tabIndex={0} aria-label={`${n.label}, ${KIND[n.kind].label}`} onClick={() => setFocus(id)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setFocus(id); } }} className="cursor-pointer outline-none focus-visible:[&>circle]:stroke-2" opacity={p.ring === 2 ? 0.6 : 1}>
                  <circle cx={p.x} cy={p.y} r={r} fill={color(n.kind)} fillOpacity={p.ring === 0 ? 0.35 : 0.18} stroke={color(n.kind)} strokeWidth={p.ring === 0 ? 2 : 1.25} />
                  <text x={p.x} y={p.y + r + 13} textAnchor="middle" fontSize={p.ring === 0 ? 14 : p.ring === 1 ? 11.5 : 10} fill="currentColor" className="fill-ivory/85 font-sans">{label}</text>
                </g>
              );
            })}
          </svg>
        </GlassPanel>
        <p className="mt-2 text-xs text-ivory/45">Showing {layout.ring1.length} direct connections{neighbors(f.id).length > 20 ? " (first 20)" : ""}. Click a node to centre it; use the filters to hide kinds. Connections are editorial relationships curated for this app, not claims of dependence between sources.</p>
      </div>
      <aside className="space-y-3" aria-live="polite">
        <GlassPanel className="p-4">
          <p className="meta flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: color(f.kind) }} />{KIND[f.kind].label}</p>
          <h3 className="mt-1 font-serif text-2xl">{f.label}</h3>
          <p className="mt-1 text-sm text-ivory/70">{f.desc}</p>
          {f.go && <Button variant="primary" className="mt-3" onClick={() => onOpen(f.go!)}>Open <ArrowRight className="ml-1 inline h-3.5 w-3.5" aria-hidden /></Button>}
          {f.ref && <Passage refStr={f.ref} compact className="mt-3" />}
        </GlassPanel>
        <GlassPanel className="p-4">
          <p className="meta mb-2">Connections ({neighbors(f.id).length})</p>
          <ul className="max-h-72 space-y-0.5 overflow-y-auto text-sm">
            {neighbors(f.id).map((n) => { const x = nodeById(n.id)!; return <li key={n.id}><button onClick={() => setFocus(n.id)} className="flex w-full items-baseline gap-2 rounded px-2 py-1 text-left hover:bg-charcoal"><span className="mt-1 h-2 w-2 shrink-0 rounded-full" style={{ background: color(x.kind) }} /><span className="text-ivory/85">{x.label}</span><span className="ml-auto shrink-0 text-xs text-ivory/40">{n.why}</span></button></li>; })}
          </ul>
        </GlassPanel>
      </aside>
    </div>
  );
}
