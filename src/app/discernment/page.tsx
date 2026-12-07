"use client";
import { ChatPanel } from "@/components/ai/ChatPanel";
import { GlassPanel, PageHeader } from "@/components/ui";

const TOPICS = ["Conviction versus guilt", "Temptation versus sin", "How should I weigh a dream I had?", "Is a spiritual experience I had from God?", "Faith and reason", "How do I discern a moral decision?", "How do different traditions interpret this passage?"];

export default function Discernment() {
  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col">
      <PageHeader title="Discernment Engine" meta="Local AI" subtitle="Structured, cautious answers: what Scripture says, historical context, interpretations, uncertainty and practical reflection. It will not tell you what God wants for you." />
      <GlassPanel className="flex min-h-0 flex-1 flex-col p-4">
        <ChatPanel scope="discernment" profile="discernment" suggestions={TOPICS} placeholder="Describe your question or experience…" className="flex-1" />
      </GlassPanel>
    </div>
  );
}
