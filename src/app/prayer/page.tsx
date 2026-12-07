"use client";
import { useEffect, useState } from "react";
import { useApp } from "@/stores/app";
import { PageHeader, Tabs } from "@/components/ui";
import { VaultGuard } from "@/components/ui/VaultGuard";
import { Composer, Lists } from "@/features/prayer/Composer";
import { PrayerLibrary } from "@/features/prayer/Library";
import { History, Lectio, Silent } from "@/features/prayer/Sessions";

type Tab = "library" | "compose" | "lists" | "lectio" | "silent" | "history";
export default function PrayerStudio() {
  const [tab, setTab] = useState<Tab>("library");
  const intent = useApp((s) => s.intent);
  useEffect(() => { if (intent === "silent" || intent === "lectio") { setTab(intent); useApp.getState().set({ intent: null }); } }, [intent]);
  return (
    <VaultGuard>
      <PageHeader title="Prayer Studio" meta="Offline" subtitle="Write, organise and practise prayer. AI-generated prayers are always labelled as drafts — never as messages from God." />
      <Tabs tabs={[{ id: "library", label: "Prayer library" }, { id: "compose", label: "My prayers" }, { id: "lists", label: "Prayer lists" }, { id: "lectio", label: "Lectio Divina" }, { id: "silent", label: "Silent prayer" }, { id: "history", label: "Sessions" }]} value={tab} onChange={setTab} />
      {tab === "library" && <PrayerLibrary />}{tab === "compose" && <Composer />}{tab === "lists" && <Lists />}{tab === "lectio" && <Lectio />}{tab === "silent" && <Silent />}{tab === "history" && <History />}
    </VaultGuard>
  );
}
