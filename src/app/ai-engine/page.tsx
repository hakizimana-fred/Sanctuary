"use client";
import { CheckCircle2, Cpu, Play, Square, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { EMBED_MODEL_SUGGESTION, PROFILES } from "@shared/profiles";
import { Button, EmptyState, ErrorNote, GlassPanel, PageHeader, Spinner } from "@/components/ui";
import { call, useEvent } from "@/lib/rpc";
import { useAsync } from "@/lib/useAsync";
import { useSettings } from "@/stores/settings";

interface Status {
  backend: "ollama" | "llamacpp"; binaryPath: string | null; reachable: boolean; version: string | null; managedPid: number | null; lastError: string | null;
  models: { name: string; size: number; quantization: string; parameterSize: string; family: string }[];
  running: { name: string; size: number; sizeVram: number }[];
  totalRamBytes: number; freeRamBytes: number; recommended: { tag: string; note: string }[]; selected: string;
}
const gb = (b: number) => `${(b / 1024 ** 3).toFixed(1)} GB`;

export default function AiEnginePage() {
  const { settings, set } = useSettings();
  const { data, error, loading, reload } = useAsync(() => call<Status>("ai.status"), []);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [diag, setDiag] = useState<{ name: string; ok: boolean; detail: string }[] | null>(null);

  useEffect(() => { const t = setInterval(reload, 6000); return () => clearInterval(t); }, [reload]);
  useEvent("ai:runtime", reload);

  const act = async (label: string, fn: () => Promise<unknown>) => {
    setBusy(label); setErr(null);
    try { await fn(); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
    setBusy(null); reload();
  };

  return (
    <>
      <PageHeader title="AI Engine" meta="Local inference" subtitle="Runs entirely on this computer, through Ollama or a local llama.cpp server, using the models already installed here. No prompts leave the machine." />
      <ErrorNote error={error ?? err} />
      <div className="mt-4 grid gap-5 xl:grid-cols-2">
        <GlassPanel className="p-5">
          <p className="meta mb-3">Runtime</p>
          {loading && !data ? <Spinner /> : data && (
            <>
              <dl className="grid grid-cols-[8rem_1fr] gap-y-1.5 font-mono text-xs text-ivory/70">
                <dt>Runtime</dt><dd>{data.backend === "llamacpp" ? "llama.cpp (llama-server), auto-detected" : "Ollama"}</dd>
                <dt>Installed</dt><dd>{data.binaryPath ?? "not found"}</dd>
                <dt>Status</dt><dd className={data.reachable ? "text-gold" : "text-ivory/50"}>{data.reachable ? `running (${data.backend === "llamacpp" ? "llama.cpp" : "Ollama " + data.version})` : "stopped"}</dd>
                <dt>RAM</dt><dd>{gb(data.freeRamBytes)} free of {gb(data.totalRamBytes)}</dd>
                {data.lastError && <><dt>Last error</dt><dd className="break-all">{data.lastError}</dd></>}
              </dl>
              <div className="mt-4 flex gap-2">
                <Button variant="primary" disabled={!!busy || data.reachable} onClick={() => act("start", () => call("ai.start"))}><Play className="mr-1 inline h-3.5 w-3.5" />Start runtime</Button>
                <Button disabled={!!busy || data.managedPid === null} onClick={() => act("stop", () => call("ai.stop"))} title={data.managedPid === null ? "Only a runtime started by this app can be stopped here" : undefined}><Square className="mr-1 inline h-3.5 w-3.5" />Stop</Button>
              </div>
              <label className="mt-4 flex items-center gap-2 text-xs text-ivory/70"><input type="checkbox" checked={settings.aiAutoStart} onChange={(e) => void set("aiAutoStart", e.target.checked)} className="accent-[rgb(var(--gold))]" />Start the runtime automatically when the app opens</label>
            </>
          )}
        </GlassPanel>

        <GlassPanel className="p-5">
          <p className="meta mb-3">Inference parameters</p>
          <div className="space-y-3 text-sm">
            <label className="flex items-center justify-between gap-3">Temperature <span className="flex items-center gap-2"><input type="range" min={0} max={1.2} step={0.05} value={settings.aiTemperature} onChange={(e) => void set("aiTemperature", Number(e.target.value))} /><span className="w-8 font-mono text-xs">{settings.aiTemperature.toFixed(2)}</span></span></label>
            <label className="flex items-center justify-between gap-3">Context length
              <select value={settings.aiNumCtx} onChange={(e) => void set("aiNumCtx", Number(e.target.value))} className="rounded-md border border-line/20 bg-charcoal px-2 py-1 text-xs">{[2048, 4096, 8192, 16384, 32768].map((n) => <option key={n}>{n}</option>)}</select></label>
            <label className="flex items-center justify-between gap-3">CPU threads <span className="text-xs text-ivory/50">0 = automatic</span>
              <input type="number" min={0} max={64} value={settings.aiNumThread} onChange={(e) => void set("aiNumThread", Math.max(0, Number(e.target.value) | 0))} className="w-20 rounded-md border border-line/20 bg-charcoal px-2 py-1 text-xs" /></label>
            <label className="flex items-center justify-between gap-3">Embedding model <span className="text-xs text-ivory/50">for library search</span>
              <select value={settings.aiEmbedModel} onChange={(e) => void set("aiEmbedModel", e.target.value)} className="max-w-[12rem] rounded-md border border-line/20 bg-charcoal px-2 py-1 text-xs"><option value="">None (keyword only)</option>{data?.models.map((m) => <option key={m.name}>{m.name}</option>)}</select></label>
          </div>
        </GlassPanel>

        <GlassPanel className="p-5 xl:col-span-2">
          <p className="meta mb-3">Local models</p>
          {data && data.models.length === 0 ? (
            <EmptyState icon={Cpu} title={data.backend === "llamacpp" ? "No GGUF model found" : "No local models installed"}>
              <p>Install the Ollama runtime, then provision a Qwen model while you still have a connection (you can disconnect afterwards):</p>
              <pre className="mt-2 overflow-x-auto rounded bg-obsidian p-3 font-mono text-xs text-ivory/80">{`curl -fsSL https://ollama.com/install.sh | sh\n${data.recommended.map((r) => `ollama pull ${r.tag}`).join("\n")}\nollama pull ${EMBED_MODEL_SUGGESTION}   # optional, for semantic library search`}</pre>
              <p className="mt-2">Fully offline? Download a GGUF file elsewhere, then run <code className="font-mono text-xs">ollama create sanctuary-qwen -f Modelfile</code> with <code className="font-mono text-xs">FROM /path/to/model.gguf</code>. See <code className="font-mono text-xs">scripts/provision-model.mjs</code>.</p>
              {data.recommended.map((r) => <p key={r.tag} className="mt-1 font-mono text-xs">For {gb(data.totalRamBytes)} RAM: <strong>{r.tag}</strong> — {r.note}</p>)}
            </EmptyState>
          ) : data && (
            <table className="w-full text-left text-sm">
              <thead className="meta"><tr><th className="pb-2">Model</th><th>Params</th><th>Quant</th><th>Size</th><th>State</th><th /></tr></thead>
              <tbody>
                {data.models.map((m) => {
                  const run = data.running.find((r) => r.name === m.name);
                  const sel = settings.aiModel === m.name;
                  return (
                    <tr key={m.name} className="border-t border-line/10">
                      <td className="py-2 font-mono text-xs">{m.name}{sel && <span className="ml-2 text-gold">● active</span>}</td>
                      <td className="text-xs">{m.parameterSize}</td><td className="text-xs">{m.quantization}</td><td className="text-xs">{gb(m.size)}</td>
                      <td className="text-xs">{run ? `loaded · ${gb(run.size)} (${gb(run.sizeVram)} VRAM)` : "unloaded"}</td>
                      <td className="space-x-1 text-right">
                        <Button disabled={sel} onClick={() => void set("aiModel", m.name)}>Use</Button>
                        {run ? <Button disabled={!!busy} onClick={() => act("unload", () => call("ai.unload", { model: m.name }))}>Unload</Button>
                          : <Button disabled={!!busy} onClick={() => act("load", () => call("ai.load", { model: m.name }))}>{busy === "load" ? "Loading…" : "Load"}</Button>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </GlassPanel>

        <GlassPanel className="p-5">
          <div className="mb-3 flex items-center justify-between"><p className="meta">Diagnostics</p>
            <Button variant="primary" disabled={!!busy} onClick={() => act("diag", async () => setDiag(await call("ai.diagnostic")))}>{busy === "diag" ? "Running…" : "Run diagnostic"}</Button></div>
          {busy === "diag" && <Spinner label="Testing generation (first load can take a minute)…" />}
          <ul className="space-y-1.5 text-sm">
            {diag?.map((s) => <li key={s.name} className="flex items-start gap-2">{s.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 text-gold" /> : <XCircle className="mt-0.5 h-4 w-4 text-ivory/40" />}<span><span className="text-ivory">{s.name}</span> <span className="text-xs text-ivory/55">{s.detail}</span></span></li>)}
          </ul>
        </GlassPanel>

        <GlassPanel className="p-5">
          <p className="meta mb-3">Profiles (system prompts over one model)</p>
          <ul className="space-y-2 text-sm">{Object.values(PROFILES).map((p) => <li key={p.id}><span className="text-ivory">{p.name}</span> <span className="text-xs text-ivory/55">— {p.blurb}</span></li>)}</ul>
        </GlassPanel>
      </div>
    </>
  );
}
