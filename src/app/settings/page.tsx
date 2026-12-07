"use client";
import { useEffect, useState, type ReactNode } from "react";
import type { AppInfo } from "@shared/ipc";
import { GlassPanel, PageHeader } from "@/components/ui";
import { api, hasBridge } from "@/lib/api";
import { VaultSettings } from "@/components/ui/VaultGuard";
import { useSettings } from "@/stores/settings";

const gb = (b: number) => `${(b / 1024 ** 3).toFixed(1)} GB`;

function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-6 border-b border-line/10 py-4 last:border-0">
      <div><p className="text-sm text-ivory">{label}</p>{hint && <p className="mt-0.5 text-xs text-ivory/50">{hint}</p>}</div>
      {children}
    </div>
  );
}

export default function SettingsPage() {
  const { settings, set, error } = useSettings();
  const [info, setInfo] = useState<AppInfo | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  // Resolved after mount so the prerendered HTML and first client render match.
  const [bridge, setBridge] = useState(false);
  useEffect(() => { setBridge(hasBridge()); }, []);
  const [aiEndpoint, setAiEndpoint] = useState(settings.aiEndpoint);

  useEffect(() => { if (hasBridge()) api().app.info().then(setInfo).catch((e) => setMsg(String(e))); }, []);
  useEffect(() => { setAiEndpoint(settings.aiEndpoint); }, [settings.aiEndpoint]);

  const run = async (fn: () => Promise<string | null>) => {
    try { setMsg(await fn()); } catch (e) { setMsg(e instanceof Error ? e.message : String(e)); }
  };
  const btn = "rounded-md border border-line/20 px-3 py-1.5 text-sm text-ivory/80 hover:bg-charcoal";

  return (
    <>
      <PageHeader title="Settings" subtitle="Appearance, local AI endpoint and backups. Nothing leaves this computer." meta="Settings" />
      {(error || msg) && <p role="status" className="mb-4 rounded-md border border-bronze/40 bg-charcoal px-4 py-2 text-sm text-parchment">{msg ?? error}</p>}
      <div className="grid max-w-3xl gap-5">
        <GlassPanel className="px-6">
          <Row label="Theme" hint="Dark is the default sanctuary theme.">
            <select value={settings.theme} onChange={(e) => void set("theme", e.target.value as "dark" | "light")} className="rounded-md border border-line/20 bg-charcoal px-2 py-1.5 text-sm">
              <option value="dark">Dark</option><option value="light">Light</option>
            </select>
          </Row>
          <Row label="Text size" hint={`${Math.round(settings.fontScale * 100)}%`}>
            <input type="range" min={0.8} max={1.6} step={0.05} value={settings.fontScale} onChange={(e) => void set("fontScale", Number(e.target.value))} aria-label="Text size" />
          </Row>
          <Row label="Reduce motion" hint="Disables animations and transitions.">
            <input type="checkbox" checked={settings.reduceMotion} onChange={(e) => void set("reduceMotion", e.target.checked)} className="h-4 w-4 accent-[rgb(var(--gold))]" />
          </Row>
          <Row label="Local AI endpoint" hint="Loopback addresses only (e.g. Ollama).">
            <input
              value={aiEndpoint}
              onChange={(e) => setAiEndpoint(e.target.value)}
              onBlur={() => aiEndpoint !== settings.aiEndpoint && void set("aiEndpoint", aiEndpoint).then(() => setMsg(null))}
              className="w-64 rounded-md border border-line/20 bg-charcoal px-2 py-1.5 font-mono text-xs"
              aria-label="Local AI endpoint"
            />
          </Row>
        </GlassPanel>

        <GlassPanel className="px-6"><VaultSettings /></GlassPanel>

        <GlassPanel className="px-6">
          <Row label="Backup" hint="Export a consistent copy of your local database.">
            <button className={btn} disabled={!bridge} onClick={() => run(async () => { const r = await api().backup.export(); return r.ok ? `Saved to ${r.path}` : null; })}>Export…</button>
          </Row>
          <Row label="Restore" hint="Replaces current data. The previous database is kept as .pre-restore. Restart afterwards.">
            <button className={btn} disabled={!bridge} onClick={() => run(async () => { const r = await api().backup.restore(); return r.ok ? "Restored. Please restart the application." : null; })}>Restore…</button>
          </Row>
        </GlassPanel>

        <GlassPanel className="p-6">
          <p className="meta mb-3">System</p>
          {info ? (
            <dl className="grid grid-cols-[9rem_1fr] gap-y-1.5 font-mono text-xs text-ivory/70">
              <dt>Version</dt><dd>{info.version}</dd>
              <dt>Schema</dt><dd>{info.schemaVersion}</dd>
              <dt>Data folder</dt><dd className="break-all">{info.userDataPath}</dd>
              <dt>Database</dt><dd className="break-all">{info.dbPath}</dd>
              <dt>RAM</dt><dd>{gb(info.freeRamBytes)} free of {gb(info.totalRamBytes)}</dd>
              <dt>CPU threads</dt><dd>{info.cpuCount}</dd>
            </dl>
          ) : <p className="text-xs text-ivory/50">{bridge ? "Loading…" : "Unavailable outside the desktop app."}</p>}
        </GlassPanel>
      </div>
    </>
  );
}
