"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { EntryView } from "@/features/unseen/EntryView";
import { Personal } from "@/features/unseen/Personal";
import { Chamber, Deliverance, Explore, Home } from "@/features/unseen/Explore";
import { Archive, Experiences, Intentions, Recitations } from "@/features/unseen/Sections";
import { entryById } from "@/features/unseen/search";

/** Immersive scenes are fetched only when an experience is opened. */
const ExperienceView = dynamic(() => import("@/features/unseen/ExperienceView"), { ssr: false, loading: () => <p className="text-sm text-ivory/55">Preparing the scene…</p> });

/** Location lives in the URL hash (#intentions/wealth, #entry/psalm-23, #archive/1-enoch) so back/forward and deep links work in the static export. */
const parse = (h: string) => { const [section = "", id] = h.replace(/^#/, "").split("/"); return { section, id }; };

export default function TheUnseen() {
  const [loc, setLoc] = useState({ section: "", id: undefined as string | undefined });
  useEffect(() => { const sync = () => { setLoc(parse(window.location.hash)); document.querySelector("main")?.scrollTo({ top: 0 }); }; sync(); window.addEventListener("hashchange", sync); return () => window.removeEventListener("hashchange", sync); }, []);
  const go = useCallback((hash: string) => { window.location.hash = hash; }, []);
  const home = () => go("");
  const nav = [["", "Home"], ["explore", "Explore"], ["intentions", "Intentions"], ["deliverance", "Deliverance"], ["recitations", "Recitations"], ["chamber", "Invocation Chamber"], ["experiences", "Experiences"], ["archive", "Archive"], ["reflection", "Reflection"]] as const;

  let view;
  switch (loc.section) {
    case "explore": view = <Explore id={loc.id} go={go} />; break;
    case "deliverance": view = <Deliverance id={loc.id} go={go} />; break;
    case "chamber": view = <Chamber id={loc.id} go={go} />; break;
    case "intentions": view = loc.id === "deliverance" ? <Deliverance go={go} /> : <Intentions id={loc.id} go={go} />; break;
    case "recitations": view = <Recitations go={go} />; break;
    case "experiences": view = loc.id ? <ExperienceView key={loc.id} id={loc.id} go={go} /> : <Experiences go={go} />; break;
    case "archive": view = <Archive id={loc.id} go={go} />; break;
    case "reflection": view = <Personal go={go} />; break;
    case "entry": { const e = loc.id ? entryById(loc.id) : undefined; view = e ? <EntryView key={e.id} entry={e} go={go} back={() => (window.history.length > 1 ? window.history.back() : go("recitations"))} /> : <Recitations go={go} />; break; }
    default: view = <Home go={go} />;
  }
  const active = loc.section === "entry" ? "recitations" : loc.section;
  return (
    <div className="unseen">
      <nav aria-label="THE UNSEEN" className="mb-8 flex flex-wrap items-center justify-center gap-1 border-b border-line/10 pb-3">
        {nav.map(([id, label]) => <button key={id} onClick={() => (id ? go(id) : home())} aria-current={active === id ? "page" : undefined} className={`rounded-full px-3.5 py-1 text-sm tracking-wide ${active === id ? "bg-charcoal text-gold" : "text-ivory/60 hover:text-ivory"}`}>{label}</button>)}
      </nav>
      {view}
    </div>
  );
}
