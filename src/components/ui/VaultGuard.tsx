"use client";
import { Lock, ShieldCheck } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { call } from "@/lib/rpc";
import { useApp } from "@/stores/app";
import { Button, ErrorNote, GlassPanel, inputCls } from "@/components/ui";

/** Shows the unlock screen when personal data is encrypted and locked; otherwise renders children. */
export function VaultGuard({ children }: { children: ReactNode }) {
  const { vault, refreshVault } = useApp();
  const [pass, setPass] = useState("");
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { void refreshVault(); }, [refreshVault]);
  if (!vault.locked) return <>{children}</>;
  return (
    <GlassPanel className="mx-auto mt-10 max-w-md p-6">
      <Lock className="mb-3 h-5 w-5 text-gold" />
      <h2 className="font-serif text-xl">Unlock your private data</h2>
      <p className="mt-1 text-sm text-ivory/60">Your journal, prayers and recovery records are encrypted on this computer.</p>
      <form className="mt-4 space-y-3" onSubmit={async (e) => { e.preventDefault(); try { await call("vault.unlock", { passphrase: pass }); setPass(""); setErr(null); await refreshVault(); } catch (x) { setErr(x instanceof Error ? x.message : String(x)); } }}>
        <input type="password" autoFocus value={pass} onChange={(e) => setPass(e.target.value)} placeholder="Passphrase" aria-label="Passphrase" className={inputCls} />
        <ErrorNote error={err} />
        <Button type="submit" variant="primary" disabled={!pass}>Unlock</Button>
      </form>
    </GlassPanel>
  );
}

/** Settings card for enabling, locking the vault. */
export function VaultSettings() {
  const { vault, refreshVault } = useApp();
  const [pass, setPass] = useState(""); const [pass2, setPass2] = useState(""); const [err, setErr] = useState<string | null>(null);
  useEffect(() => { void refreshVault(); }, [refreshVault]);
  if (vault.enabled) return (
    <div className="flex items-center justify-between gap-4 py-4">
      <div><p className="flex items-center gap-2 text-sm"><ShieldCheck className="h-4 w-4 text-gold" /> Encryption at rest is on</p><p className="mt-0.5 text-xs text-ivory/50">Journal, prayers and recovery records are AES-256-GCM encrypted. {vault.locked ? "Currently locked." : "Unlocked for this session."}</p></div>
      {!vault.locked && <Button onClick={async () => { await call("vault.lock"); await refreshVault(); }}>Lock now</Button>}
    </div>
  );
  return (
    <form className="space-y-3 py-4" onSubmit={async (e) => { e.preventDefault(); if (pass !== pass2) return setErr("Passphrases do not match"); try { await call("vault.setup", { passphrase: pass }); setPass(""); setPass2(""); setErr(null); await refreshVault(); } catch (x) { setErr(x instanceof Error ? x.message : String(x)); } }}>
      <p className="text-sm">Encrypt journal, prayers and recovery records <span className="text-ivory/50">(optional)</span></p>
      <p className="text-xs text-ivory/50">Choose a passphrase of at least 8 characters. <strong className="text-parchment">If you forget it, encrypted data cannot be recovered.</strong> Existing entries are encrypted immediately.</p>
      <div className="grid gap-2 sm:grid-cols-2"><input type="password" value={pass} onChange={(e) => setPass(e.target.value)} placeholder="Passphrase" aria-label="New passphrase" className={inputCls} /><input type="password" value={pass2} onChange={(e) => setPass2(e.target.value)} placeholder="Repeat passphrase" aria-label="Repeat passphrase" className={inputCls} /></div>
      <ErrorNote error={err} />
      <Button type="submit" variant="primary" disabled={pass.length < 8}>Enable encryption</Button>
    </form>
  );
}
