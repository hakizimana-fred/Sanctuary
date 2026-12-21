"use client";
import { Search } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Button, EmptyState, ErrorNote, GlassPanel, inputCls, Spinner } from "@/components/ui";
import { call } from "@/lib/rpc";
import { fmtMin, type SermonRow } from "@/lib/pulpit";
import { BookOpen } from "lucide-react";
import { SermonView } from "./SermonView";

export function Archive({ onEnter, openId, setOpenId }: { onEnter: (id: number) => void; openId: number | null; setOpenId: (id: number | null) => void }) {
  const [q, setQ] = useState("");
  const [rows, setRows] = useState<SermonRow[] | null>(null);
  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const [ans, setAns] = useState<{ answer: string; sources: { id: number; title: string; at: string }[] } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const load = useCallback(() => call<SermonRow[]>("pulpit.sermons", { q: q || undefined }).then(setRows, (e) => setErr(String(e.message))), [q]);
  useEffect(() => { const h = setTimeout(() => void load(), 200); return () => clearTimeout(h); }, [load, openId]);

  if (openId) return <SermonView id={openId} onEnter={onEnter} onClose={() => setOpenId(null)} onDeleted={() => setOpenId(null)} />;
  const ask = async () => { setAsking(true); setErr(null); setAns(null); try { setAns(await call("pulpit.recall", { question })); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); } finally { setAsking(false); } };
  return (
    <div className="space-y-4">
      <GlassPanel className="space-y-2 p-4">
        <p className="meta">Ask about your past sermons</p>
        <div className="flex gap-2"><input className={inputCls} value={question} onChange={(e) => setQuestion(e.target.value)} onKeyDown={(e) => e.key === "Enter" && question.trim().length > 2 && void ask()} placeholder="What did we discuss in the sermon about forgiveness last week?" /><Button variant="primary" disabled={asking || question.trim().length < 3} onClick={() => void ask()}>{asking ? "Searching…" : "Ask"}</Button></div>
        {asking && <Spinner label="Reading your archived sermons…" />}
        {ans && <div className="rounded-md border border-line/10 p-3 text-sm leading-relaxed text-ivory/85"><p className="whitespace-pre-wrap">{ans.answer}</p>{!!ans.sources.length && <p className="mt-2 text-xs text-ivory/50">From: {ans.sources.map((s) => <button key={s.id} onClick={() => setOpenId(s.id)} className="mr-2 text-gold underline">{s.title} ({s.at.slice(0, 10)})</button>)}</p>}<p className="mt-1 text-[11px] text-ivory/35">Answered only from the saved text of these sermons.</p></div>}
        <ErrorNote error={err} />
      </GlassPanel>
      <div className="relative"><Search className="absolute left-3 top-2.5 h-4 w-4 text-ivory/40" /><input className={`${inputCls} pl-9`} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search titles, subjects, transcripts, Scripture and notes…" /></div>
      {!rows ? <Spinner /> : !rows.length ? <EmptyState icon={BookOpen} title={q ? "No sermons match" : "Your sermon library is empty"}>{q ? "Try other words." : "Prepared sermons and services are saved here automatically, with their audio."}</EmptyState> : (
        <ul className="grid gap-3 md:grid-cols-2">
          {rows.map((r) => (
            <li key={r.id}><GlassPanel className="h-full p-4"><button className="w-full text-left" onClick={() => setOpenId(r.id)}>
              <p className="meta">{r.kind === "service" ? "Service" : "Sermon"} · {r.createdAt.slice(0, 10)}{r.status !== "ready" ? ` · ${r.status}` : ""}</p>
              <h3 className="font-serif text-xl text-ivory">{r.title}</h3>
              <p className="mt-1 line-clamp-2 text-sm text-ivory/60">{r.subject}</p>
              <p className="mt-2 text-xs text-ivory/45">{fmtMin(r.durationSec)} · {r.voice} · {r.wordCount.toLocaleString()} words{r.audioReady ? " · audio ready" : ""}{r.hymns ? ` · ${r.hymns}` : ""}</p>
            </button>
              <div className="mt-2 flex gap-2"><Button disabled={r.status !== "ready"} onClick={() => onEnter(r.id)}>Listen</Button><Button variant="ghost" onClick={() => setOpenId(r.id)}>Open</Button></div></GlassPanel></li>
          ))}
        </ul>
      )}
    </div>
  );
}
