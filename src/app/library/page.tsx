"use client";
import { useState } from "react";
import { PageHeader, Tabs } from "@/components/ui";
import { Dictionary } from "@/features/library/Dictionary";
import { Ask } from "@/features/library/Ask";
import { DocReader, Documents, type Doc } from "@/features/library/Documents";

type Tab = "docs" | "ask" | "dictionary";
export default function LibraryPage() {
  const [tab, setTab] = useState<Tab>("docs");
  const [reading, setReading] = useState<{ doc: Doc; idx: number } | null>(null);
  const openDoc = (doc: Doc, idx = 0) => setReading({ doc, idx });
  return (
    <>
      <PageHeader title="Theological Library" meta="Offline · your documents" subtitle="Import books, search them and ask questions with cited answers. Includes a theological dictionary." />
      {reading ? <DocReader doc={reading.doc} start={reading.idx} back={() => setReading(null)} /> : (
        <>
          <Tabs tabs={[{ id: "docs", label: "Documents" }, { id: "ask", label: "Ask your library" }, { id: "dictionary", label: "Dictionary" }]} value={tab} onChange={setTab} />
          {tab === "docs" && <Documents open={(d, i) => openDoc(d, i)} />}{tab === "ask" && <Ask openDoc={(d, i) => openDoc(d, i)} />}{tab === "dictionary" && <Dictionary />}
        </>
      )}
    </>
  );
}
