"use client";
import Link from "next/link";
import { useState } from "react";
import { ChatPanel } from "@/components/ai/ChatPanel";
import { Button, GlassPanel, PageHeader, Tabs } from "@/components/ui";
import { VaultGuard } from "@/components/ui/VaultGuard";
import { Journal } from "@/features/sanctum/Journal";
import { Learn } from "@/features/sanctum/Learn";
import { Goals, Overview, Support, Triggers } from "@/features/sanctum/Recovery";
import { Urge } from "@/features/sanctum/Urge";
import { useApp } from "@/stores/app";
import { useEffect } from "react";

type Tab = "overview" | "learn" | "goals" | "triggers" | "journal" | "companion" | "support";

export default function InnerSanctum() {
  const [tab, setTab] = useState<Tab>("overview");
  const [urge, setUrge] = useState(false);
  const { vault, refreshVault } = useApp();
  const intent = useApp((s) => s.intent);
  useEffect(() => { if (intent === "urge") { setUrge(true); useApp.getState().set({ intent: null }); } }, [intent]);
  useEffect(() => { void refreshVault(); }, [refreshVault]);
  return (
    <VaultGuard>
      <PageHeader title="Inner Sanctum" meta="Private · grace over shame" subtitle="Spiritual formation and habit recovery. No purity scores, no rankings, no streak-shaming."
        actions={!urge && <Button variant="primary" onClick={() => setUrge(true)}>I’m having a strong urge</Button>} />
      {!vault.enabled && <p className="mb-4 rounded-md border border-line/10 bg-charcoal/50 px-4 py-2 text-xs text-ivory/60">Your records are stored locally but not encrypted. You can turn on encryption at rest in <Link href="/settings/" className="text-gold underline">Settings</Link>.</p>}
      {urge ? <Urge onDone={() => setUrge(false)} /> : (
        <>
          <Tabs tabs={[{ id: "overview", label: "Overview" }, { id: "learn", label: "Learn" }, { id: "goals", label: "Goals" }, { id: "triggers", label: "Trigger journal" }, { id: "journal", label: "Journal" }, { id: "companion", label: "Recovery companion" }, { id: "support", label: "Support" }]} value={tab} onChange={setTab} />
          {tab === "overview" && <Overview />}{tab === "learn" && <Learn />}{tab === "goals" && <Goals />}{tab === "triggers" && <Triggers />}{tab === "journal" && <Journal />}{tab === "support" && <Support />}
          {tab === "companion" && <GlassPanel className="flex h-[32rem] max-w-3xl flex-col p-4"><ChatPanel scope="recovery" profile="recovery" className="flex-1" placeholder="What’s on your mind?" suggestions={["I slipped and I feel ashamed", "Help me understand my triggers", "I’m struggling tonight"]} /></GlassPanel>}
        </>
      )}
    </VaultGuard>
  );
}
