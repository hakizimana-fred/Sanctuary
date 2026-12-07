"use client";
import type { LucideIcon } from "lucide-react";
import { AlertTriangle, Loader2 } from "lucide-react";
import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { renderMarkdown } from "@/lib/markdown";

export function GlassPanel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`glass rounded-xl ${className}`}>{children}</section>;
}

export function PageHeader({ title, subtitle, meta, actions }: { title: string; subtitle?: string; meta?: string; actions?: ReactNode }) {
  return (
    <header className="mb-6 flex items-start justify-between gap-4">
      <div>
        {meta && <p className="meta mb-2">{meta}</p>}
        <h1 className="font-serif text-4xl font-semibold tracking-tight text-ivory">{title}</h1>
        {subtitle && <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ivory/65">{subtitle}</p>}
      </div>
      {actions}
    </header>
  );
}

export function EmptyState({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-2 rounded-lg border border-dashed border-line/15 p-5">
      <Icon className="h-5 w-5 text-bronze" aria-hidden />
      <p className="font-serif text-lg text-ivory">{title}</p>
      {children && <div className="text-sm leading-relaxed text-ivory/60">{children}</div>}
    </div>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="rounded border border-line/20 bg-charcoal px-1.5 py-0.5 font-mono text-[10px] text-ivory/70">{children}</kbd>;
}

export function Spinner({ label }: { label?: string }) {
  return <span role="status" className="inline-flex items-center gap-2 text-xs text-ivory/60"><Loader2 className="h-3.5 w-3.5 animate-spin" />{label ?? "Loading…"}</span>;
}

export function ErrorNote({ error, onRetry }: { error: string | null; onRetry?: () => void }) {
  if (!error) return null;
  return (
    <p role="alert" className="flex items-start gap-2 rounded-md border border-bronze/40 bg-charcoal px-3 py-2 text-sm text-parchment">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
      <span className="flex-1">{error}</span>
      {onRetry && <button onClick={onRetry} className="text-gold underline">Retry</button>}
    </p>
  );
}

export function Button({ variant = "default", className = "", ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "default" | "primary" | "ghost" | "danger" }) {
  const v = { default: "border-line/20 text-ivory/80 hover:bg-charcoal", primary: "border-gold/50 bg-gold/10 text-gold hover:bg-gold/20", ghost: "border-transparent text-ivory/60 hover:bg-charcoal hover:text-ivory", danger: "border-line/20 text-ivory/60 hover:border-red-400/50 hover:text-red-300" }[variant];
  return <button {...p} className={`rounded-md border px-3 py-1.5 text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${v} ${className}`} />;
}

export const inputCls = "w-full rounded-md border border-line/20 bg-charcoal/70 px-3 py-2 text-sm text-ivory placeholder:text-ivory/35";

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string }[]; value: T; onChange: (t: T) => void }) {
  return (
    <div role="tablist" className="mb-5 flex flex-wrap gap-1 border-b border-line/10">
      {tabs.map((t) => (
        <button key={t.id} role="tab" aria-selected={value === t.id} onClick={() => onChange(t.id)}
          className={`-mb-px border-b-2 px-3 py-2 text-sm transition-colors ${value === t.id ? "border-gold text-gold" : "border-transparent text-ivory/60 hover:text-ivory"}`}>{t.label}</button>
      ))}
    </div>
  );
}

export function Markdown({ text, className = "" }: { text: string; className?: string }) {
  return <div className={`md ${className}`} dangerouslySetInnerHTML={{ __html: renderMarkdown(text) }} />;
}

/** Two resizable panes with a draggable divider; ratio persists locally. */
export function SplitView({ id, left, right, initial = 0.58 }: { id: string; left: ReactNode; right: ReactNode; initial?: number }) {
  const [ratio, setRatio] = useState(initial);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { try { const v = Number(localStorage.getItem(`split:${id}`)); if (v > 0.2 && v < 0.8) setRatio(v); } catch { /* storage unavailable */ } }, [id]);
  const drag = (e: React.PointerEvent) => {
    e.preventDefault();
    const rect = box.current!.getBoundingClientRect();
    const move = (ev: PointerEvent) => setRatio(Math.min(0.8, Math.max(0.2, (ev.clientX - rect.left) / rect.width)));
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); setRatio((r) => { try { localStorage.setItem(`split:${id}`, String(r)); } catch { /* ignore */ } return r; }); };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
  };
  return (
    <div ref={box} className="flex min-h-0 flex-1 gap-0">
      <div style={{ width: `${ratio * 100}%` }} className="min-w-0 overflow-y-auto pr-3">{left}</div>
      <div role="separator" aria-orientation="vertical" tabIndex={0} onPointerDown={drag}
        onKeyDown={(e) => { if (e.key === "ArrowLeft") setRatio((r) => Math.max(0.2, r - 0.03)); if (e.key === "ArrowRight") setRatio((r) => Math.min(0.8, r + 0.03)); }}
        className="w-1.5 shrink-0 cursor-col-resize rounded bg-line/10 hover:bg-gold/40" />
      <div className="min-w-0 flex-1 overflow-y-auto pl-3">{right}</div>
    </div>
  );
}
