"use client";
import { Bookmark } from "lucide-react";
import { BOOKS } from "@shared/bible";
import { EmptyState } from "@/components/ui";
import { call } from "@/lib/rpc";
import { useAsync } from "@/lib/useAsync";

interface Ann { id: number; targetRef: string; kind: string; color: string | null; body: string | null }
export function MarksTab({ open }: { open: (b: number, c: number, v: number) => void }) {
  const { data, reload } = useAsync(() => call<Ann[]>("ann.list", { targetType: "verse" }), []);
  if (!data?.length) return <EmptyState icon={Bookmark} title="No bookmarks, highlights or notes yet">Select verses in the reader to add them.</EmptyState>;
  return (
    <ul className="max-w-2xl space-y-2">{data.map((a) => {
      const [b, c, v] = a.targetRef.split(".").map(Number);
      return <li key={a.id} className="flex items-start justify-between gap-3 rounded-lg border border-line/10 p-3 text-sm">
        <div><button className="font-mono text-[11px] text-gold hover:underline" onClick={() => open(b, c, v)}>{BOOKS[b - 1].name} {c}:{v}</button> <span className="meta ml-2" style={a.color ? { color: a.color } : undefined}>{a.kind}</span>{a.body && <p className="mt-1 text-ivory/80">{a.body}</p>}</div>
        <button className="text-xs text-ivory/40 hover:text-gold" onClick={async () => { await call("ann.delete", { id: a.id }); reload(); }}>remove</button></li>;
    })}</ul>
  );
}
