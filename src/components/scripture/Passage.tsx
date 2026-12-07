"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { BOOKS, parseRef, type Verse } from "@shared/bible";
import { call } from "@/lib/rpc";
import { useAsync } from "@/lib/useAsync";
import { useApp, useDefaultTranslation } from "@/stores/app";

export function refLabel(refStr: string): string {
  const r = parseRef(refStr);
  return r ? `${BOOKS[r.book - 1].name} ${r.chapter}${r.vStart ? ":" + r.vStart + (r.vEnd ? "-" + r.vEnd : "") : ""}` : refStr;
}

/** Shows a passage's real text from the local Bible, or just the reference when no translation is imported. */
export function Passage({ refStr, compact = false, className = "" }: { refStr: string; compact?: boolean; className?: string }) {
  const router = useRouter();
  const t = useDefaultTranslation();
  const openScripture = useApp((s) => s.openScripture);
  const loadTranslations = useApp((s) => s.loadTranslations);
  useEffect(() => { void loadTranslations(); }, [loadTranslations]);
  const { data } = useAsync(() => (t ? call<Verse[]>("scripture.passage", { translationId: t.id, ref: refStr }) : Promise.resolve([])), [t?.id, refStr]);
  const valid = !!parseRef(refStr);
  return (
    <figure className={`rounded-lg border border-line/10 bg-obsidian/40 px-4 py-3 ${className}`}>
      {data && data.length > 0 ? (
        <blockquote className={`scripture text-ivory/90 ${compact ? "text-base" : ""}`}>
          {data.map((v) => <span key={v.verse}><sup className="mr-1 font-mono text-[9px] text-bronze">{v.verse}</sup>{v.text} </span>)}
        </blockquote>
      ) : (
        <p className="text-xs italic text-ivory/45">{!valid ? "Reference not recognised." : t ? "Not found in the imported translation." : "Import a Bible translation to see this text here."}</p>
      )}
      <figcaption className="mt-1 flex items-center justify-between">
        <button onClick={() => { openScripture(refStr); router.push("/scripture/"); }} className="font-mono text-[11px] text-gold hover:underline">{refLabel(refStr)}</button>
        {t && <span className="meta">{t.abbr}{t.isSample ? " · sample" : ""}</span>}
      </figcaption>
    </figure>
  );
}
