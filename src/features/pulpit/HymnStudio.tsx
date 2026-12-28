"use client";
import { Heart, ListMusic, Music2, Pause, Play, Plus, Repeat, Repeat1, Shuffle, SkipBack, SkipForward, Trash2, Upload } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button, EmptyState, ErrorNote, GlassPanel, inputCls } from "@/components/ui";
import { call } from "@/lib/rpc";
import { isPlayable, setTunesEnabled, TUNE_CREDIT, useTunesEnabled, withTune } from "@/lib/hymnTunes";
import { engine, fmtTime, type Hymn } from "@/lib/pulpit";

interface Col { id: string; name: string; n: number }
interface Playlist { id: number; name: string; hymns: Hymn[] }

export function HymnStudio() {
  const [cols, setCols] = useState<Col[]>([]);
  const [col, setCol] = useState<string>("");
  const [q, setQ] = useState(""); const [favs, setFavs] = useState(false);
  const [list, setList] = useState<Hymn[]>([]);
  const [lists, setLists] = useState<Playlist[]>([]);
  const [recent, setRecent] = useState<Hymn[]>([]);
  const [cur, setCur] = useState<Hymn | null>(null);
  const [queue, setQueue] = useState<Hymn[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [rep, setRep] = useState<"off" | "all" | "one">("off");
  const [shuffle, setShuffle] = useState(false);
  const [rate, setRate] = useState(1);
  const [t, setT] = useState({ pos: 0, dur: 0, playing: false });
  const a = useRef<HTMLAudioElement | null>(null);
  const tunesOn = useTunesEnabled();
  const loadedId = useRef<number | null>(null);
  const [busy, setBusy] = useState(false);
  const stateRef = useRef({ queue, cur, rep, shuffle });
  stateRef.current = { queue, cur, rep, shuffle };

  const reload = useCallback(async () => {
    try {
      setList(await call<Hymn[]>("hymn.list", { collection: col || undefined, q: q || undefined, favorites: favs || undefined }));
      setCols(await call<Col[]>("hymn.collections")); setLists(await call<Playlist[]>("playlist.list")); setRecent(await call<Hymn[]>("hymn.recent"));
    } catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
  }, [col, q, favs]);
  useEffect(() => { const h = setTimeout(() => void reload(), 150); return () => clearTimeout(h); }, [reload]);
  useEffect(() => { const el = new Audio(); a.current = el; el.addEventListener("timeupdate", () => setT((x) => ({ ...x, pos: el.currentTime, dur: isFinite(el.duration) ? el.duration : 0 }))); el.addEventListener("play", () => setT((x) => ({ ...x, playing: true }))); el.addEventListener("pause", () => setT((x) => ({ ...x, playing: false }))); el.addEventListener("ended", () => next(true)); return () => { el.pause(); el.removeAttribute("src"); }; }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const play = async (h0: Hymn, q2?: Hymn[]) => {
    if (!isPlayable(h0)) { setCur(h0); a.current?.pause(); return; }
    engine.pause(); // never two voices at once
    setCur(h0); if (q2) setQueue(q2);
    setBusy(true); const h = await withTune(h0); setBusy(false);
    if (!h.audioUrl) { setErr("This hymn's tune could not be prepared."); return; }
    setCur(h);
    const el = a.current!;
    el.src = h.audioUrl; el.playbackRate = rate; el.preservesPitch = true; loadedId.current = h.id;
    try { await el.play(); void call("hymn.played", { id: h.id, seconds: Math.max(1, h.durationSec) }).then(reload); } catch { setErr("Playback failed for this recording."); }
  };
  const next = (auto = false, dir = 1) => {
    const { queue: qu, cur: c, rep: r, shuffle: sh } = stateRef.current;
    const playable = qu.filter(isPlayable);
    if (!c || !playable.length) return;
    if (auto && r === "one") { void play(c); return; }
    let i = playable.findIndex((x) => x.id === c.id);
    if (sh) i = Math.floor(Math.random() * playable.length); else i += dir;
    if (i >= playable.length) { if (r === "all") i = 0; else return; }
    if (i < 0) i = playable.length - 1;
    void play(playable[i]);
  };
  const toggle = () => { const el = a.current!; if (!cur || !isPlayable(cur)) return; if (loadedId.current !== cur.id) { void play(cur); return; } if (el.paused) { engine.pause(); void el.play(); } else el.pause(); };
  const importFiles = async () => { setErr(null); try { await call("hymn.import"); await reload(); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); } };
  const fav = async (h: Hymn) => { await call("hymn.update", { id: h.id, favorite: !h.favorite }); if (cur?.id === h.id) setCur({ ...h, favorite: !h.favorite }); void reload(); };
  const addToList = async (h: Hymn) => {
    let pl = lists;
    if (!pl.length) { const name = prompt("Name your first playlist"); if (!name) return; await call("playlist.create", { name }); pl = await call<Playlist[]>("playlist.list"); }
    const pick = pl.length === 1 ? pl[0] : pl.find((p) => p.name === prompt(`Add to which playlist?\n${pl.map((p) => p.name).join("\n")}`));
    if (pick) { await call("playlist.add", { playlistId: pick.id, hymnId: h.id }); void reload(); }
  };
  const withAudio = useMemo(() => list.filter(isPlayable), [list, tunesOn]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <input className={`${inputCls} max-w-xs`} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search titles, lyrics, authors…" />
          <label className="flex items-center gap-1.5 text-sm text-ivory/70" title="Play the built-in public-domain organ tunes"><input type="checkbox" checked={tunesOn} onChange={(e) => setTunesEnabled(e.target.checked)} />Organ tunes</label>
          <label className="flex items-center gap-1.5 text-sm text-ivory/70"><input type="checkbox" checked={favs} onChange={(e) => setFavs(e.target.checked)} />Favorites</label>
          <Button onClick={() => void importFiles()}><Upload className="mr-1.5 inline h-4 w-4" />Import audio</Button>
          {!!withAudio.length && <Button variant="ghost" onClick={() => { setQueue(withAudio); void play(withAudio[0], withAudio); }}>Play all</Button>}
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button onClick={() => setCol("")} className={`rounded-full border px-2.5 py-1 text-xs ${!col ? "border-gold/60 text-gold" : "border-line/15 text-ivory/60"}`}>All</button>
          {cols.map((c) => <button key={c.id} onClick={() => setCol(c.id)} className={`rounded-full border px-2.5 py-1 text-xs ${col === c.id ? "border-gold/60 text-gold" : "border-line/15 text-ivory/60 hover:text-ivory"}`}>{c.name.replace(/^Hymns of (the )?|Hymns$/g, "").replace(" Christian", "") || c.name} <span className="text-ivory/35">{c.n}</span></button>)}
        </div>
        <ErrorNote error={err} />
        <p className="rounded-md border border-line/10 px-3 py-2 text-xs leading-relaxed text-ivory/50">Hymn <em>texts</em> are public domain. Hymns marked <em>organ tune</em> play a public-domain tune from the Open Hymnal Project on a built-in organ, with no internet needed. Recordings are not bundled, since they carry their own copyright; import your own and it replaces the organ tune, in Hymn Studio and in sermons.</p>
        {!list.length ? <EmptyState icon={Music2} title="No hymns match">Try another search or collection.</EmptyState> : (
          <ul className="divide-y divide-line/10 rounded-lg border border-line/10">
            {list.map((h) => (
              <li key={h.id} className={`flex items-center gap-2 px-3 py-2 ${cur?.id === h.id ? "bg-charcoal/70" : ""}`}>
                <button onClick={() => void play(h, withAudio)} aria-label={`Play ${h.title}`} className={`rounded-full border p-1.5 ${isPlayable(h) ? "border-gold/40 text-gold hover:bg-gold/10" : "border-line/15 text-ivory/30"}`}>{isPlayable(h) ? <Play className="h-3.5 w-3.5" /> : <Music2 className="h-3.5 w-3.5" />}</button>
                <button onClick={() => setCur(h)} className="min-w-0 flex-1 text-left"><span className="block truncate font-serif text-lg text-ivory">{h.title}</span><span className="block truncate text-xs text-ivory/50">{[h.author, h.year, h.artist].filter(Boolean).join(" · ")}{h.audioUrl ? "" : h.hasTune && tunesOn ? " · organ tune" : " · lyrics only"}</span></button>
                <button onClick={() => void fav(h)} aria-label="Favorite" className={h.favorite ? "text-gold" : "text-ivory/35 hover:text-gold"}><Heart className={`h-4 w-4 ${h.favorite ? "fill-current" : ""}`} /></button>
                <button onClick={() => void addToList(h)} aria-label="Add to playlist" className="text-ivory/35 hover:text-gold"><Plus className="h-4 w-4" /></button>
                <button onClick={() => setQueue((qu) => (qu.some((x) => x.id === h.id) || !isPlayable(h) ? qu : [...qu, h]))} aria-label="Add to queue" className="text-ivory/35 hover:text-gold"><ListMusic className="h-4 w-4" /></button>
              </li>
            ))}
          </ul>
        )}
        {!!recent.length && <div><p className="meta mb-1.5">Recently played</p><div className="flex flex-wrap gap-1.5">{recent.map((h) => <button key={h.id} onClick={() => void play(h, withAudio)} className="rounded border border-line/15 px-2 py-1 text-xs text-ivory/70 hover:text-gold">{h.title}</button>)}</div></div>}
        <div>
          <p className="meta mb-1.5">Playlists</p>
          <div className="space-y-2">
            {lists.map((p) => (
              <GlassPanel key={p.id} className="p-3">
                <div className="flex items-center justify-between"><span className="font-serif text-lg text-ivory">{p.name} <span className="text-xs text-ivory/40">{p.hymns.length}</span></span>
                  <span className="flex gap-1"><Button variant="ghost" disabled={!p.hymns.some(isPlayable)} onClick={() => { const q2 = p.hymns.filter(isPlayable); setQueue(q2); void play(q2[0], q2); }}>Play</Button><Button variant="danger" onClick={() => void call("playlist.delete", { id: p.id }).then(reload)}><Trash2 className="h-3.5 w-3.5" /></Button></span></div>
                <ul className="mt-1 text-sm text-ivory/65">{p.hymns.map((h) => <li key={h.id} className="flex justify-between"><button onClick={() => setCur(h)} className="hover:text-gold">{h.title}</button><button aria-label="Remove" onClick={() => void call("playlist.remove", { playlistId: p.id, hymnId: h.id }).then(reload)} className="text-ivory/30 hover:text-red-300">×</button></li>)}</ul>
              </GlassPanel>
            ))}
            <Button variant="ghost" onClick={() => { const name = prompt("Playlist name"); if (name) void call("playlist.create", { name }).then(reload); }}><Plus className="mr-1 inline h-3.5 w-3.5" />New playlist</Button>
          </div>
        </div>
      </div>

      <aside className="space-y-3 lg:sticky lg:top-0 lg:self-start">
        <GlassPanel className="p-4">
          {cur ? (<>
            <p className="meta">{isPlayable(cur) ? (busy ? "Preparing tune…" : "Now playing") : "Lyrics"}</p>
            <h3 className="font-serif text-2xl text-gold">{cur.title}</h3>
            <p className="text-xs text-ivory/55">{[cur.author, cur.year && `(${cur.year})`, cur.artist, cur.album].filter(Boolean).join(" · ")}</p>
            <div className="mt-3 max-h-64 overflow-y-auto whitespace-pre-wrap border-l border-gold/20 pl-3 font-serif text-[17px] leading-relaxed text-ivory/85">{cur.lyrics || "No lyrics stored for this recording. You can add them by editing the hymn."}</div>
            <p className="mt-2 text-[11px] text-ivory/40">{cur.lyricsLicense}{cur.audioLicense ? ` · Audio: ${cur.audioLicense}` : ""}</p>
            <div className="mt-3 flex items-center gap-2">
              <div className="h-1.5 flex-1 cursor-pointer overflow-hidden rounded bg-ivory/15" onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); if (a.current && t.dur) a.current.currentTime = ((e.clientX - r.left) / r.width) * t.dur; }}><div className="h-full bg-gold/80" style={{ width: `${t.dur ? (t.pos / t.dur) * 100 : 0}%` }} /></div>
              <span className="font-mono text-[11px] text-ivory/50">{fmtTime(t.pos)} / {fmtTime(t.dur || cur.durationSec)}</span>
            </div>
            <div className="mt-2 flex items-center justify-between">
              <div className="flex items-center gap-1">
                <button onClick={() => setShuffle((s) => !s)} aria-label="Shuffle" className={`p-1.5 ${shuffle ? "text-gold" : "text-ivory/50"}`}><Shuffle className="h-4 w-4" /></button>
                <button onClick={() => next(false, -1)} aria-label="Previous" className="p-1.5 text-ivory/70 hover:text-gold"><SkipBack className="h-4 w-4" /></button>
                <button onClick={toggle} disabled={!isPlayable(cur) || busy} aria-label={t.playing ? "Pause" : "Play"} className="rounded-full border border-gold/50 p-2 text-gold disabled:opacity-30">{t.playing ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}</button>
                <button onClick={() => next(false, 1)} aria-label="Next" className="p-1.5 text-ivory/70 hover:text-gold"><SkipForward className="h-4 w-4" /></button>
                <button onClick={() => setRep((r) => (r === "off" ? "all" : r === "all" ? "one" : "off"))} aria-label={`Repeat ${rep}`} className={`p-1.5 ${rep !== "off" ? "text-gold" : "text-ivory/50"}`}>{rep === "one" ? <Repeat1 className="h-4 w-4" /> : <Repeat className="h-4 w-4" />}</button>
              </div>
              <label className="flex items-center gap-1 text-xs text-ivory/60">Speed<select value={rate} onChange={(e) => { const r = Number(e.target.value); setRate(r); if (a.current) a.current.playbackRate = r; }} className="rounded border border-line/20 bg-charcoal px-1 py-0.5">{[0.85, 1, 1.1, 1.25].map((r) => <option key={r} value={r}>{r}×</option>)}</select></label>
            </div>
            <div className="mt-3 flex flex-wrap gap-2 border-t border-line/10 pt-3">
              <Button onClick={() => void call("hymn.attachAudio", { id: cur.id }).then(reload).then(() => call<Hymn>("hymn.get", { id: cur.id })).then((h) => h && setCur(h))}>{cur.audioUrl && cur.audioLicense !== TUNE_CREDIT ? "Replace recording" : "Attach recording"}</Button>
              {cur.audioUrl && cur.audioLicense !== TUNE_CREDIT && <Button variant="ghost" onClick={() => void call("hymn.removeAudio", { id: cur.id }).then(reload).then(() => setCur({ ...cur, audioUrl: null }))}>Remove audio</Button>}
              {!cur.bundled && <Button variant="danger" onClick={() => void call("hymn.delete", { id: cur.id }).then(() => { setCur(null); void reload(); })}>Delete</Button>}
            </div>
          </>) : <EmptyState icon={Music2} title="Choose a hymn">Select a hymn to read its lyrics and play any attached recording.</EmptyState>}
        </GlassPanel>
        {!!queue.length && <GlassPanel className="p-3"><p className="meta mb-1">Queue ({queue.length})</p><ul className="max-h-40 space-y-0.5 overflow-y-auto text-sm text-ivory/70">{queue.map((h, i) => <li key={`${h.id}-${i}`} className="flex justify-between"><button onClick={() => void play(h)} className={`truncate text-left hover:text-gold ${cur?.id === h.id ? "text-gold" : ""}`}>{h.title}</button><button aria-label="Remove from queue" onClick={() => setQueue((qu) => qu.filter((_, j) => j !== i))} className="text-ivory/30 hover:text-red-300">×</button></li>)}</ul><Button variant="ghost" className="mt-1" onClick={() => setQueue([])}>Clear queue</Button></GlassPanel>}
      </aside>
    </div>
  );
}
