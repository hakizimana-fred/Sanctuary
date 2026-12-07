"use client";
import { useMemo, useState } from "react";
import { Passage } from "@/components/scripture/Passage";
import { Button, ErrorNote, Markdown, inputCls } from "@/components/ui";
import { call } from "@/lib/rpc";
import { DICTIONARY } from "./dictionary";

export function Dictionary() {
  const [q, setQ] = useState(""); const [sel, setSel] = useState(DICTIONARY[0].term);
  const [ai, setAi] = useState<Record<string, string>>({}); const [busy, setBusy] = useState(false); const [err, setErr] = useState<string | null>(null);
  const list = useMemo(() => DICTIONARY.filter((e) => `${e.term} ${e.definition} ${e.related.join(" ")}`.toLowerCase().includes(q.toLowerCase())).sort((a, b) => a.term.localeCompare(b.term)), [q]);
  const e = DICTIONARY.find((x) => x.term === sel) ?? list[0];
  const explain = async () => { setBusy(true); setErr(null); try { setAi({ ...ai, [e.term]: await call<string>("ai.complete", { profile: "scholar", prompt: `Explain the theological term "${e.term}" for an educated lay reader in about 150 words. Note where traditions differ. Do not quote sources.` }) }); } catch (x) { setErr(x instanceof Error ? x.message : String(x)); } setBusy(false); };
  return (
    <div className="grid gap-6 lg:grid-cols-[14rem_1fr]">
      <div><input value={q} onChange={(x) => setQ(x.target.value)} placeholder="Search terms…" aria-label="Search dictionary" className={inputCls} />
        <ul className="mt-3 space-y-0.5">{list.map((x) => <li key={x.term}><button onClick={() => setSel(x.term)} className={`w-full rounded px-3 py-1.5 text-left text-sm ${x.term === e?.term ? "bg-charcoal text-gold" : "text-ivory/70 hover:bg-charcoal/50"}`}>{x.term}</button></li>)}{list.length === 0 && <li className="text-sm text-ivory/50">No matches.</li>}</ul></div>
      {e && <article className="max-w-2xl space-y-4">
        <h2 className="font-serif text-3xl">{e.term}</h2><p className="scripture !text-lg">{e.definition}</p>
        {e.etymology && <p className="text-sm text-ivory/65"><span className="meta mr-2">Etymology</span>{e.etymology}</p>}
        <div><p className="meta mb-2">Biblical references</p><div className="space-y-2">{e.refs.map((r) => <Passage key={r} refStr={r} compact />)}</div></div>
        <div><p className="meta mb-1">Historical development</p><p className="text-sm leading-relaxed text-ivory/80">{e.history}</p></div>
        <div><p className="meta mb-1">Theological perspectives</p><p className="text-sm leading-relaxed text-ivory/80">{e.perspectives}</p></div>
        <p className="text-sm text-ivory/65"><span className="meta mr-2">Related</span>{e.related.map((r) => { const hit = DICTIONARY.find((d) => d.term === r); return hit ? <button key={r} onClick={() => setSel(r)} className="mr-2 text-gold hover:underline">{r}</button> : <span key={r} className="mr-2">{r}</span>; })}</p>
        <p className="text-sm italic text-ivory/65"><span className="meta mr-2 not-italic">Usage</span>{e.usage}</p>
        <div className="rounded-lg border border-line/10 p-4"><div className="flex items-center justify-between"><p className="meta">AI explanation (local model)</p><Button disabled={busy} onClick={explain}>{busy ? "Thinking…" : ai[e.term] ? "Regenerate" : "Explain"}</Button></div>
          <ErrorNote error={err} />{ai[e.term] && <><Markdown text={ai[e.term]} className="mt-2" /><p className="mt-1 font-mono text-[10px] text-ivory/40">AI-generated — verify against reliable sources.</p></>}</div>
        <p className="font-mono text-[10px] text-ivory/35">Editorial entry written for this app.</p>
      </article>}
    </div>
  );
}
