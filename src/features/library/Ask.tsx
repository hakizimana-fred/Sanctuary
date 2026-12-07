"use client";
import { useState } from "react";
import { ChatPanel } from "@/components/ai/ChatPanel";
import { EmptyState, GlassPanel } from "@/components/ui";
import { call } from "@/lib/rpc";
import { useAsync } from "@/lib/useAsync";
import { FileQuestion } from "lucide-react";
import { loc, type Doc, type Hit } from "./Documents";

const RULES = `You answer questions about the user's own documents using ONLY the numbered excerpts below.
- Cite every claim with its excerpt number like [1] or [2][3]. Never cite a number that is not listed.
- Separate what the AUTHOR says ("The author argues… [1]") from your own synthesis ("My synthesis: …").
- If the excerpts do not support an answer, say so plainly instead of guessing; never claim a document says something it does not.
- Do not invent page numbers; use the page/section labels given.`;

export function Ask({ openDoc }: { openDoc: (d: Doc, idx: number) => void }) {
  const docs = useAsync(() => call<Doc[]>("library.list"), []);
  const [scope, setScope] = useState<number[]>([]);
  const [sources, setSources] = useState<Hit[]>([]);
  const [retrieving, setRetrieving] = useState(false);
  if (docs.data?.length === 0) return <EmptyState icon={FileQuestion} title="Import a document first">Ask questions about your own books once they are in the library.</EmptyState>;
  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_22rem]">
      <GlassPanel className="flex h-[34rem] flex-col p-4">
        <ChatPanel scope="library" scopeKey={scope.join(",") || "all"} profile="scholar" className="flex-1" placeholder="Ask about your documents…" contextLabel={retrieving ? "retrieving…" : sources.length ? `${sources.length} excerpts retrieved locally` : "retrieved per question"}
          prepare={async (text) => {
            setRetrieving(true);
            try {
              const hits = await call<Hit[]>("library.retrieve", { q: text, docIds: scope.length ? scope : undefined, k: 6 });
              setSources(hits);
              if (!hits.length) return { context: `${RULES}\n\nNo excerpts matched this question. Say that the library has no relevant passages.` };
              return { context: `${RULES}\n\n${hits.map((h, i) => `[${i + 1}] (${h.title}${loc(h) ? ", " + loc(h) : ""})\n${h.text}`).join("\n\n")}` };
            } finally { setRetrieving(false); }
          }} />
      </GlassPanel>
      <div className="space-y-4">
        <div><p className="meta mb-2">Restrict to documents</p><ul className="max-h-44 space-y-1 overflow-y-auto text-sm">{docs.data?.map((d) => <li key={d.id}><label className="flex items-center gap-2"><input type="checkbox" checked={scope.includes(d.id)} onChange={(e) => setScope(e.target.checked ? [...scope, d.id] : scope.filter((x) => x !== d.id))} className="accent-[rgb(var(--gold))]" /><span className="truncate">{d.title}</span></label></li>)}</ul><p className="mt-1 text-[11px] text-ivory/40">{scope.length ? `${scope.length} selected` : "Searching all documents"}</p></div>
        <div><p className="meta mb-2">Sources for the last question</p>{sources.length === 0 ? <p className="text-xs text-ivory/50">Numbered excerpts appear here so you can check every [n] citation.</p> :
          <ol className="space-y-2">{sources.map((s, i) => <li key={s.id} className="rounded-lg border border-line/10 p-2 text-xs"><button className="font-mono text-gold hover:underline" onClick={() => { const d = docs.data?.find((x) => x.id === s.docId); if (d) openDoc(d, s.idx); }}>[{i + 1}] {s.title}{loc(s) && ` · ${loc(s)}`}</button><p className="mt-1 line-clamp-3 text-ivory/65">{s.text}</p></li>)}</ol>}</div>
      </div>
    </div>
  );
}
