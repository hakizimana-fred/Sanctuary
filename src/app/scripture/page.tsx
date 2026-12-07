"use client";
import { useEffect, useState } from "react";
import { Button, ErrorNote, PageHeader, Tabs } from "@/components/ui";
import { LanguagesTab } from "@/features/scripture/LanguagesTab";
import { MarksTab } from "@/features/scripture/MarksTab";
import { PlansTab } from "@/features/scripture/PlansTab";
import { Reader } from "@/features/scripture/Reader";
import { SearchTab } from "@/features/scripture/SearchTab";
import { call } from "@/lib/rpc";
import { useApp, useDefaultTranslation } from "@/stores/app";

type Tab = "read" | "search" | "plans" | "languages" | "marks";

export default function ScripturePage() {
  const [tab, setTab] = useState<Tab>("read");
  const [pos, setPos] = useState({ book: 43, chapter: 1 });
  const [err, setErr] = useState<string | null>(null);
  const { translations, loadTranslations, scriptureRef } = useApp();
  const t = useDefaultTranslation();
  useEffect(() => { void loadTranslations(); }, [loadTranslations]);
  useEffect(() => { if (scriptureRef) setTab("read"); }, [scriptureRef]);
  const openAt = (book: number, chapter: number) => { setPos({ book, chapter }); setTab("read"); };
  return (
    <>
      <PageHeader title="Scripture Terminal" meta={t ? `${t.name} (${t.abbr})${t.isSample ? " — dev sample" : ""} · ${t.license}` : "No translation"} subtitle="Read, search and study Scripture entirely offline."
        actions={<Button onClick={async () => { try { await call("scripture.import"); await loadTranslations(); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); } }}>Import translation…</Button>} />
      <ErrorNote error={err} />
      {translations.length > 0 && <div className="mb-2 flex flex-wrap gap-2 text-[11px] text-ivory/45">{translations.map((x) => <span key={x.id} className="rounded border border-line/10 px-2 py-0.5 font-mono">{x.abbr} · {x.verseCount.toLocaleString()} verses · {x.license}</span>)}</div>}
      <Tabs tabs={[{ id: "read", label: "Read" }, { id: "search", label: "Search" }, { id: "plans", label: "Plans & history" }, { id: "languages", label: "Original languages" }, { id: "marks", label: "Bookmarks & notes" }]} value={tab} onChange={setTab} />
      {tab === "read" && <Reader pos={pos} setPos={setPos} />}
      {tab === "search" && <SearchTab open={(b, c) => openAt(b, c)} />}
      {tab === "plans" && <PlansTab open={(b, c) => openAt(b, c)} />}
      {tab === "languages" && <LanguagesTab />}
      {tab === "marks" && <MarksTab open={(b, c) => openAt(b, c)} />}
    </>
  );
}
