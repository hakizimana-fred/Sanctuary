"use client";
import { Sparkles } from "lucide-react";
import { useState } from "react";
import { ChatPanel } from "@/components/ai/ChatPanel";
import { Button } from "@/components/ui";

/** Local-model Q&A that is handed only the source record. It is opt-in, and the model is told to cite the supplied sources and nothing else. */
export function AskPanel({ scopeKey, context, label, suggestions }: { scopeKey: string; context: string; label: string; suggestions: string[] }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      {!open ? (
        <Button onClick={() => setOpen(true)}><Sparkles className="mr-1.5 inline h-3.5 w-3.5" />Ask the local AI about this</Button>
      ) : (
        <div className="rounded-xl border border-line/10 bg-obsidian/30 p-4">
          <p className="mb-3 text-xs leading-relaxed text-ivory/55">A local model answers using only this record and is instructed to cite its numbered sources. It can still make mistakes: check any claim against the references above. It runs offline on this computer.</p>
          <div className="h-[28rem]"><ChatPanel scope="unseen" scopeKey={scopeKey} profile="scholar" context={context} contextLabel={label} suggestions={suggestions} className="h-full" placeholder="Ask about the words, the history, or where scholars disagree…" /></div>
        </div>
      )}
    </div>
  );
}
