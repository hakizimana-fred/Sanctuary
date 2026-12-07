"use client";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { Kbd } from "@/components/ui";
import { hasBridge } from "@/lib/api";
import { call } from "@/lib/rpc";
import { SECTIONS } from "@/lib/sections";
import { useApp } from "@/stores/app";
import { useSettings } from "@/stores/settings";
import type { Workspace } from "@shared/ipc";

interface Command { id: string; label: string; hint?: string; run(): void }
interface Found { kind: string; title: string; snippet: string; route: string; ref?: string; id?: number; idx?: number }

export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false); const [q, setQ] = useState(""); const [idx, setIdx] = useState(0);
  const [found, setFound] = useState<Found[]>([]); const [spaces, setSpaces] = useState<Workspace[]>([]);
  const input = useRef<HTMLInputElement>(null);
  const { settings, set } = useSettings();
  const theme = settings.theme;
  const go = (href: string, intent?: string) => { useApp.getState().set({ intent: intent ?? null }); router.push(href); };

  const commands = useMemo<Command[]>(() => [
    ...SECTIONS.map((s) => ({ id: s.id, label: `Open ${s.label}`, run: () => go(s.href) })),
    { id: "silent", label: "Begin Silent Prayer", run: () => go("/prayer/", "silent") },
    { id: "lectio", label: "Begin Lectio Divina", run: () => go("/prayer/", "lectio") },
    { id: "urge", label: "Start Recovery Session (urge support)", run: () => go("/inner-sanctum/", "urge") },
    { id: "heaven", label: "Enter Heaven Room", run: () => go("/heaven-room/") },
    { id: "qwen", label: "Ask Qwen (Discernment Engine)", run: () => go("/discernment/") },
    { id: "lib", label: "Search Library", run: () => go("/library/") },
    { id: "dict", label: "Open Theology Dictionary", run: () => go("/library/") },
    { id: "theme", label: `Change theme → ${theme === "dark" ? "light" : "dark"}`, run: () => void set("theme", theme === "dark" ? "light" : "dark") },
    ...spaces.flatMap((w) => [
      { id: `ws-${w.id}`, label: `Switch Workspace: ${w.name}`, run: () => { const l = w.layout as { route?: string; sidebarCollapsed?: boolean }; if (typeof l.sidebarCollapsed === "boolean") void set("sidebarCollapsed", l.sidebarCollapsed); router.push(l.route ?? "/"); } },
      { id: `wss-${w.id}`, label: `Save current layout to workspace: ${w.name}`, run: () => void window.sanctuary?.workspaces.save({ id: w.id, name: w.name, layout: { route: location.pathname, sidebarCollapsed: settings.sidebarCollapsed } }) },
    ]),
    ...(q.trim().length > 1 ? [{ id: "newws", label: `Create workspace “${q.trim()}” from current layout`, run: () => void (window.sanctuary?.workspaces.save({ name: q.trim(), layout: { route: location.pathname, sidebarCollapsed: settings.sidebarCollapsed } })) }] : []),
  ], [router, theme, set, spaces, q, settings.sidebarCollapsed]); // eslint-disable-line react-hooks/exhaustive-deps
  const results = commands.filter((c) => c.label.toLowerCase().includes(q.toLowerCase()));
  const total = results.length + found.length;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen((o) => !o); } else if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => { if (open) { setQ(""); setIdx(0); setFound([]); setTimeout(() => input.current?.focus(), 0); if (hasBridge()) window.sanctuary!.workspaces.list().then(setSpaces).catch(() => {}); } }, [open]);
  useEffect(() => {
    if (!open || q.trim().length < 3 || !hasBridge()) { setFound([]); return; }
    const t = setTimeout(() => call<Found[]>("search.global", { q: q.trim() }).then(setFound).catch(() => setFound([])), 250);
    return () => clearTimeout(t);
  }, [q, open]);

  if (!open) return null;
  const openFound = (f: Found) => {
    const s = useApp.getState();
    if (f.kind === "Scripture" && f.ref) s.openScripture(f.ref);
    if (f.kind === "Note" && f.id) s.set({ noteId: f.id });
    if (f.kind === "Lesson" && f.id) s.set({ courseId: f.id });
    if (f.kind === "Library" && f.id !== undefined) s.set({ libraryChunk: { docId: f.id, idx: f.idx ?? 0 } });
    router.push(f.route); setOpen(false);
  };
  const choose = (i: number) => { if (i < results.length) { results[i].run(); setOpen(false); } else if (found[i - results.length]) openFound(found[i - results.length]); };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 pt-[12vh]" onMouseDown={() => setOpen(false)}>
      <div role="dialog" aria-label="Command palette" className="glass w-full max-w-xl overflow-hidden rounded-xl" onMouseDown={(e) => e.stopPropagation()}>
        <input ref={input} value={q} onChange={(e) => { setQ(e.target.value); setIdx(0); }} placeholder="Type a command, or search Scripture, notes, lessons and library…" aria-label="Command or search"
          onKeyDown={(e) => { if (e.key === "ArrowDown") { e.preventDefault(); setIdx((i) => Math.min(i + 1, total - 1)); } if (e.key === "ArrowUp") { e.preventDefault(); setIdx((i) => Math.max(i - 1, 0)); } if (e.key === "Enter") choose(idx); }}
          className="w-full border-b border-line/10 bg-transparent px-4 py-3.5 text-sm outline-none placeholder:text-ivory/40" />
        <ul className="max-h-80 overflow-y-auto p-1.5" role="listbox">
          {total === 0 && <li className="px-3 py-4 text-sm text-ivory/50">No matches.</li>}
          {results.map((c, i) => (
            <li key={c.id} role="option" aria-selected={i === idx}><button onMouseEnter={() => setIdx(i)} onClick={() => choose(i)} className={`flex w-full items-center rounded-md px-3 py-2 text-left text-sm ${i === idx ? "bg-charcoal text-gold" : "text-ivory/80"}`}>
              {c.id === "theme" && (theme === "dark" ? <Sun className="mr-2 h-4 w-4" /> : <Moon className="mr-2 h-4 w-4" />)}{c.label}</button></li>
          ))}
          {found.length > 0 && <li className="meta px-3 pb-1 pt-3">Search results</li>}
          {found.map((f, j) => { const i = results.length + j; return <li key={`${f.kind}${j}`} role="option" aria-selected={i === idx}><button onMouseEnter={() => setIdx(i)} onClick={() => choose(i)} className={`block w-full rounded-md px-3 py-2 text-left ${i === idx ? "bg-charcoal" : ""}`}><span className="text-sm text-ivory/90"><span className="meta mr-2">{f.kind}</span>{f.title}</span>{f.snippet && <span className="block truncate text-xs text-ivory/50">{f.snippet}</span>}</button></li>; })}
        </ul>
        <div className="flex gap-3 border-t border-line/10 px-4 py-2 text-[11px] text-ivory/50"><span><Kbd>↑</Kbd> <Kbd>↓</Kbd> navigate</span><span><Kbd>Enter</Kbd> run</span><span><Kbd>Esc</Kbd> close</span></div>
      </div>
    </div>
  );
}
