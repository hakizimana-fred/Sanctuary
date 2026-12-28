"use client";
import { Bookmark, Check, Church as ChurchIcon, Download, Mic2, Pencil, RefreshCw, Replace, Trash2, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Button, ErrorNote, GlassPanel, inputCls, Spinner } from "@/components/ui";
import { call, useEvent } from "@/lib/rpc";
import { GenerationPanel } from "./GenerationPanel";
import { fmtMin, getSermon, type Hymn, type Sermon } from "@/lib/pulpit";

/** The prepared sermon: transcript, scripture verification, hymn choices, voice, audio preparation and notes. Shared by the sermon, service and archive screens. */
export function SermonView({ id, onEnter, onClose, onDeleted }: { id: number; onEnter: (id: number) => void; onClose?: () => void; onDeleted?: () => void }) {
  const [s, setS] = useState<Sermon | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [voices, setVoices] = useState<{ id: string; name: string; installed: boolean }[]>([]);
  const [hymns, setHymns] = useState<Hymn[]>([]);
  const [audio, setAudio] = useState<Record<number, string>>({});
  const [prog, setProg] = useState<{ done: number; total: number } | null>(null);
  const [note, setNote] = useState("");
  const [editing, setEditing] = useState<{ id: number; body: string } | null>(null);
  const [picker, setPicker] = useState<{ sectionId: number | null; afterIdx: number } | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const [saved, setSaved] = useState<Record<number, boolean>>({});
  /** Copies a prayer from the sermon into Prayer Studio → My prayers (needs the vault unlocked, like every prayer). */
  const savePrayer = async (sec: { id: number; kind: string; heading: string; label: string; body: string }, title: string) => {
    setErr(null);
    try {
      await call("prayer.save", { category: "Sermon prayers", title: `${title}: ${sec.label.toLowerCase()}`.slice(0, 200), body: sec.body.replace(/\[pause\]|\[beat\]/gi, "").trim(), aiGenerated: true });
      setSaved((x) => ({ ...x, [sec.id]: true }));
    } catch (e) { setErr(`${e instanceof Error ? e.message : String(e)} (Prayer Studio keeps prayers in the private vault: unlock it there, then try again.)`); }
  };

  const load = useCallback(() => getSermon(id).then(setS, (e) => setErr(String(e.message ?? e))), [id]);
  useEffect(() => { void load(); void call<typeof voices>("pulpit.voices").then(setVoices).catch(() => {}); void call<Hymn[]>("hymn.list", {}).then(setHymns).catch(() => {}); }, [load]);
  useEvent("pulpit:progress", (d) => { if (d.sermonId === id) void load(); });
  useEvent("pulpit:section", (d) => { if (d.sermonId === id) void load(); });
  useEvent("pulpit:audio", (d) => {
    if (d.sermonId !== id) return;
    setProg(d.total && d.done < d.total ? { done: d.done, total: d.total } : null);
    setAudio((a) => ({ ...a, [d.sectionId]: d.state === "error" ? `error: ${d.error}` : d.state }));
    if (d.state === "ready" || d.state === "error") void load();
  });

  if (!s) return err ? <ErrorNote error={err} /> : <Spinner />;
  const act = async (fn: () => Promise<unknown>) => { setErr(null); try { await fn(); await load(); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); } };
  const spoken = s.sections.filter((x) => x.needsSpeech);
  const ready = spoken.filter((x) => x.speechUrl).length;
  const writing = s.status === "writing";
  const allReady = spoken.length > 0 && ready === spoken.length;
  const v = s.validation;

  return (
    <div className="space-y-4">
      <GlassPanel className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="meta">{s.kind === "service" ? "AI-generated devotional service" : "AI-generated sermon"} · {s.createdAt.slice(0, 10)}</p>
            <h2 className="font-serif text-3xl text-ivory">{s.title}</h2>
            <p className="mt-1 max-w-2xl text-sm text-ivory/65">{s.message}</p>
            <p className="mt-2 text-xs text-ivory/50">{s.wordCount.toLocaleString()} words · about {fmtMin(s.durationSec)} · {s.voice.name} · written locally by {s.model ?? "the local model"}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {onClose && <Button variant="ghost" onClick={onClose} aria-label="Close"><X className="h-4 w-4" /></Button>}
            <Button variant="primary" disabled={!spoken.length || (writing && !ready)} onClick={() => onEnter(s.id)}><ChurchIcon className="mr-1.5 inline h-4 w-4" />Enter the Virtual Church</Button>
            <Button onClick={() => void act(() => call("pulpit.sermon.export", { id }))}><Download className="mr-1.5 inline h-4 w-4" />Export</Button>
            <Button variant="danger" onClick={() => { if (confirm("Delete this sermon and its cached audio?")) void call("pulpit.sermon.delete", { id }).then(() => (onDeleted ?? onClose)?.()); }}><Trash2 className="h-4 w-4" /></Button>
          </div>
        </div>
        {(s.status === "paused" || s.status === "failed") && (
          <div className="mt-3 rounded-md border border-bronze/40 bg-charcoal/60 p-3 text-sm text-parchment">
            <p>{s.status === "paused" ? "Writing is paused." : `Writing stopped: ${s.progress || "unknown error"}.`} {s.sections.length} section{s.sections.length === 1 ? "" : "s"} saved ({s.wordCount.toLocaleString()} words). Nothing is lost.</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button variant="primary" onClick={() => void act(() => call("pulpit.resume", { id }))}>Resume writing from where it stopped</Button>
              <Button onClick={() => void act(() => call("pulpit.finish", { id }))} disabled={!s.sections.length}>Keep it as it is</Button>
            </div>
          </div>
        )}
        <ErrorNote error={err} />
      </GlassPanel>

      {writing && <GenerationPanel id={id} canListen={ready > 0} onEnter={() => onEnter(s.id)} />}
      {!writing && !!s.sections.length && (
        <GlassPanel className="flex flex-wrap items-center gap-3 p-4">
          <Mic2 className="h-4 w-4 text-bronze" />
          <label className="text-sm text-ivory/70">Voice
            <select className={`${inputCls} ml-2 inline-block w-auto`} value={s.voice.id} onChange={(e) => void act(() => call("pulpit.sermon.update", { id, voice: e.target.value }).then(() => call("pulpit.audio.prepare", { sermonId: id })))}>
              {voices.map((x) => <option key={x.id} value={x.id} disabled={!x.installed}>{x.name}{x.installed ? "" : " (not installed)"}</option>)}
            </select>
          </label>
          <span className="text-sm text-ivory/60">{ready}/{spoken.length} sections voiced{prog ? ` · rendering ${prog.done}/${prog.total}` : ""}</span>
          <Button onClick={() => void act(() => call("pulpit.audio.prepare", { sermonId: id }))} disabled={allReady && !prog}>{allReady ? "Audio ready" : "Prepare audio"}</Button>
          <span className="text-xs text-ivory/45">Speech is cached; only changed sections are re-rendered.</span>
        </GlassPanel>
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="space-y-3">
          {s.sections.map((sec) => (
            <GlassPanel key={sec.id} className="p-4">
              <div className="flex items-start justify-between gap-2">
                <div><p className="meta">{sec.kind === "hymn" ? "Worship interlude" : sec.label}{sec.ref ? ` · ${sec.ref}` : ""}</p>
                  <h3 className="font-serif text-xl text-ivory">{sec.kind === "hymn" ? (sec.hymn?.title ?? "No hymn selected") : sec.heading && sec.heading !== sec.label ? sec.heading : sec.label}</h3></div>
                <div className="flex shrink-0 items-center gap-1 text-xs text-ivory/50">
                  {sec.needsSpeech && <span title={audio[sec.id]}>{audio[sec.id]?.startsWith("error") ? "voice error" : audio[sec.id] === "rendering" ? "rendering…" : sec.speechUrl ? `voiced ${Math.round(sec.speechMs / 1000)}s` : "not voiced"}</span>}
                  {sec.needsSpeech && <Button variant="ghost" title="Regenerate this section’s voice" onClick={() => void act(() => call("pulpit.audio.prepare", { sermonId: id, sectionId: sec.id, force: true, priority: true }))}><RefreshCw className="h-3.5 w-3.5" /></Button>}
                  {sec.kind === "hymn" && <><Button variant="ghost" title="Replace hymn" onClick={() => setPicker({ sectionId: sec.id, afterIdx: sec.idx })}><Replace className="h-3.5 w-3.5" /></Button><Button variant="ghost" title="Remove hymn" onClick={() => void act(() => call("pulpit.sermon.setHymn", { sectionId: sec.id, hymnId: null }))}><Trash2 className="h-3.5 w-3.5" /></Button></>}
                  {["prayer", "closing_prayer", "benediction"].includes(sec.kind) && <Button variant="ghost" title="Save to Prayer Studio" onClick={() => void savePrayer(sec, s.title)}>{saved[sec.id] ? "Saved ✓" : "Save prayer"}</Button>}
                  <Button variant="ghost" title="Bookmark" onClick={() => void act(() => call("pulpit.note.add", { sermonId: id, sectionId: sec.id, kind: "bookmark", body: sec.heading || sec.label }))}><Bookmark className="h-3.5 w-3.5" /></Button>
                </div>
              </div>
              {sec.kind === "hymn" ? (
                <div className="mt-2 text-sm text-ivory/65">
                  {sec.hymn ? <>
                    <p>{sec.hymn.author}{sec.hymn.audioUrl ? ` · recording attached${sec.hymn.artist ? ` (${sec.hymn.artist})` : ""}` : " · no recording attached: the hymn text will be read aloud. Attach audio in Hymn Studio to hear it sung."}</p>
                    <button className="mt-1 text-xs text-gold underline" onClick={() => setOpen(open === sec.id ? null : sec.id)}>{open === sec.id ? "Hide lyrics" : "Show lyrics"}</button>
                    {open === sec.id && <pre className="mt-2 whitespace-pre-wrap font-serif text-base text-ivory/85">{sec.body}</pre>}
                  </> : <p>Choose a hymn for this interlude.</p>}
                </div>
              ) : (
                <div className="mt-2 space-y-2 font-serif text-[17px] leading-relaxed text-ivory/85">{sec.body.replace(/\[pause\]|\[beat\]/gi, "").split(/\n\s*\n/).slice(0, open === sec.id ? 999 : 2).map((p, i) => <p key={i}>{p}</p>)}
                  {sec.body.split(/\n\s*\n/).length > 2 && <button className="font-sans text-xs text-gold underline" onClick={() => setOpen(open === sec.id ? null : sec.id)}>{open === sec.id ? "Show less" : "Read the full section"}</button>}</div>
              )}
            </GlassPanel>
          ))}
          {!writing && s.status === "ready" && <Button variant="ghost" onClick={() => setPicker({ sectionId: null, afterIdx: Math.max(0, s.sections.length - 2) })}>+ Add a hymn interlude</Button>}
        </div>

        <aside className="space-y-3">
          <GlassPanel className="p-4">
            <p className="meta mb-2">Scripture ({s.scripture.length})</p>
            <div className="flex flex-wrap gap-1.5">{s.scripture.map((r) => <span key={r} className="rounded border border-gold/30 px-1.5 py-0.5 font-mono text-[11px] text-gold/90">{r}</span>)}</div>
            <p className="mt-3 text-xs text-ivory/50">Every reference was checked against the local Bible{v.removed?.length ? `; ${v.removed.length} unverifiable reference${v.removed.length > 1 ? "s were" : " was"} removed (${v.removed.slice(0, 3).join(", ")})` : "; none had to be removed"}. Scripture readings are copied verbatim from your installed translation.</p>
            {!!v.unverifiedQuotes?.length && <details className="mt-2 text-xs text-ivory/55"><summary className="cursor-pointer text-bronze">{v.unverifiedQuotes.length} quoted phrase(s) not found in the supplied passages</summary><ul className="mt-1 list-disc pl-4">{v.unverifiedQuotes.map((q, i) => <li key={i}>“{q}…”</li>)}</ul><p className="mt-1">Treat these as paraphrase until you check them.</p></details>}
          </GlassPanel>
          {!!s.keyLessons.length && <GlassPanel className="p-4"><p className="meta mb-2">Key lessons</p><ul className="list-disc space-y-1 pl-4 text-sm text-ivory/80">{s.keyLessons.map((k, i) => <li key={i}>{k}</li>)}</ul></GlassPanel>}
          {!!s.questions.length && <GlassPanel className="p-4"><p className="meta mb-2">Reflection questions</p><ul className="list-disc space-y-1 pl-4 text-sm text-ivory/80">{s.questions.map((k, i) => <li key={i}>{k}</li>)}</ul></GlassPanel>}
          <GlassPanel className="p-4">
            <p className="meta mb-2">My notes & bookmarks</p>
            <ul className="mb-2 space-y-1 text-sm text-ivory/80">{s.notes.map((n) => <li key={n.id} className="flex items-start justify-between gap-2">{editing?.id === n.id ? (<>
              <textarea autoFocus className={`${inputCls} h-16 flex-1`} value={editing.body} onChange={(e) => setEditing({ id: n.id, body: e.target.value })} />
              <button aria-label="Save changes" className="text-ivory/60 hover:text-gold" onClick={() => void act(async () => { await call("pulpit.note.update", { id: n.id, body: editing.body }); setEditing(null); })}><Check className="h-3.5 w-3.5" /></button>
              <button aria-label="Cancel edit" className="text-ivory/40 hover:text-ivory" onClick={() => setEditing(null)}><X className="h-3 w-3" /></button>
            </>) : (<>
              <span className="flex-1">{n.kind === "bookmark" ? "🔖 " : ""}{n.body}</span>
              <button aria-label="Edit note" className="text-ivory/40 hover:text-gold" onClick={() => setEditing({ id: n.id, body: n.body })}><Pencil className="h-3 w-3" /></button>
              <button aria-label="Delete note" className="text-ivory/40 hover:text-red-300" onClick={() => void act(() => call("pulpit.note.delete", { id: n.id }))}><X className="h-3 w-3" /></button>
            </>)}</li>)}{!s.notes.length && <li className="text-xs text-ivory/45">Nothing yet.</li>}</ul>
            <textarea className={`${inputCls} h-20`} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Write a note about this sermon…" />
            <Button className="mt-2" disabled={!note.trim()} onClick={() => void act(async () => { await call("pulpit.note.add", { sermonId: id, body: note }); setNote(""); })}>Save note</Button>
          </GlassPanel>
          <p className="px-1 text-xs leading-relaxed text-ivory/45">This message was prepared by an AI teaching assistant from Scripture and your local library. It is not from an ordained pastor and does not speak for God. Please test everything against Scripture and keep close to a real church community.</p>
        </aside>
      </div>

      {picker && (
        <div role="dialog" aria-modal className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-6" onClick={() => setPicker(null)}>
          <GlassPanel className="max-h-[80vh] w-full max-w-lg overflow-y-auto p-4"><div onClick={(e) => e.stopPropagation()}>
            <p className="meta mb-2">Choose a hymn</p>
            <ul className="space-y-1">{hymns.map((h) => (
              <li key={h.id}><button className="w-full rounded px-2 py-1.5 text-left text-sm text-ivory/80 hover:bg-charcoal hover:text-gold" onClick={() => void act(async () => { if (picker.sectionId) await call("pulpit.sermon.setHymn", { sectionId: picker.sectionId, hymnId: h.id }); else await call("pulpit.sermon.addHymn", { sermonId: id, afterIdx: picker.afterIdx, hymnId: h.id }); setPicker(null); })}>
                {h.title} <span className="text-xs text-ivory/45">{h.author}{h.audioUrl ? " · ♪ recording" : ""}</span></button></li>))}</ul>
          </div></GlassPanel>
        </div>
      )}
    </div>
  );
}
