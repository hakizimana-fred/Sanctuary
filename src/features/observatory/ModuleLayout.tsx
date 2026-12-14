"use client";
import { useState, type ReactNode } from "react";
import { ChatPanel } from "@/components/ai/ChatPanel";
import { Tabs } from "@/components/ui";
import type { ProfileId } from "@shared/profiles";

export type Tab = "foundation" | "history" | "traditions" | "scholarship" | "debates" | "reflect" | "ai";
const TABS: { id: Tab; label: string }[] = [{ id: "foundation", label: "Scriptural foundation" }, { id: "history", label: "Historical" }, { id: "traditions", label: "Traditions" }, { id: "scholarship", label: "Academic" }, { id: "debates", label: "Debates" }, { id: "reflect", label: "Reflection" }, { id: "ai", label: "Ask the Scholar" }];

export interface ModuleLayoutProps {
  /** Resets the selected tab when the subject changes. */
  id: string; title: string; summary: string;
  panels: Record<Exclude<Tab, "ai">, ReactNode>;
  ai: { scopeKey: string; profile?: ProfileId; context: string; contextLabel: string; quick: string[]; suggestions?: string[] };
  footer?: ReactNode;
}

/** The one Observatory layout: title, summary, the seven horizontal tabs, content beneath. Every module renders through it. */
export function ModuleLayout({ title, summary, panels, ai, footer }: ModuleLayoutProps) {
  const [tab, setTab] = useState<Tab>("foundation");
  return (
    <div className="min-w-0">
      <h2 className="font-serif text-3xl">{title}</h2><p className="mt-1 text-sm text-ivory/65">{summary}</p>
      <div className="mt-4"><Tabs tabs={TABS} value={tab} onChange={setTab} /></div>
      {tab !== "ai" && panels[tab]}
      {tab === "ai" && <div className="h-[30rem] max-w-3xl"><ChatPanel scope="observatory" scopeKey={ai.scopeKey} profile={ai.profile ?? "scholar"} profiles={["scholar", "companion", "discernment"]} context={ai.context} contextLabel={ai.contextLabel} quick={ai.quick} suggestions={ai.suggestions} className="h-full" /></div>}
      {footer}
    </div>
  );
}
