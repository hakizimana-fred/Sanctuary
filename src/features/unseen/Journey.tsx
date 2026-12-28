"use client";
import { ArrowLeft, Check } from "lucide-react";
import { useEffect, useState } from "react";
import { Passage } from "@/components/scripture/Passage";
import { Button, ErrorNote, inputCls } from "@/components/ui";
import { VaultGuard } from "@/components/ui/VaultGuard";
import { call } from "@/lib/rpc";
import { useAsync } from "@/lib/useAsync";
import { DELIVERANCE_PATHS, DELIVERANCE_STEPS } from "./content/categories";
import { SESSIONS } from "./content/deliverance";
import { entryById } from "./search";

type Go = (hash: string) => void;
export interface Journey { pathId: string; step: number; commitment: string; startedAt: string; updatedAt: string; completedAt: string | null }

export function Session({ id, go }: { id: string; go: Go }) {
  const p = DELIVERANCE_PATHS.find((x) => x.id === id);
  const s = SESSIONS[id];
  if (!p || !s) return null;
  return (
    <div className="mx-auto max-w-3xl pb-16">
      <button onClick={() => go("deliverance")} className="mb-4 inline-flex items-center gap-1 text-sm text-ivory/60 hover:text-gold"><ArrowLeft className="h-3.5 w-3.5" aria-hidden />Deliverance</button>
      <h1 className="font-serif text-5xl text-ivory">{p.title}</h1>
      <p className="mt-2 font-serif text-xl italic text-parchment">{p.blurb}</p>
      <div className="mt-5 rounded-lg border border-bronze/30 bg-charcoal/40 p-4 text-sm leading-relaxed text-ivory/75">This is a space for prayer, scripture and reflection. It promises no outcome and does not replace a doctor, counsellor, pastor or treatment. A difficulty of mind or body is not assumed to have a spiritual cause. If you are in danger or crisis, contact emergency services or a crisis line now.</div>
      <VaultGuard><Steps path={p.id} s={s} starts={p.starts} go={go} /></VaultGuard>
    </div>
  );
}

function Steps({ path, s, starts, go }: { path: string; s: (typeof SESSIONS)[string]; starts: string[]; go: Go }) {
  const { data, error, reload } = useAsync(() => call<Journey[]>("unseen.journeys"), []);
  const mine = data?.find((j) => j.pathId === path);
  const [step, setStep] = useState(1);
  const [commit, setCommit] = useState("");
  const [saved, setSaved] = useState(false);
  useEffect(() => { if (mine) { setStep((c) => (c === 1 ? Math.min(mine.step, 7) : c)); setCommit((c) => c || mine.commitment); } }, [mine?.pathId]); // eslint-disable-line react-hooks/exhaustive-deps
  const save = (to: number, extra: { commitment?: string; complete?: boolean } = {}) => call("unseen.journey.save", { pathId: path, step: to, ...extra }).then(() => { setSaved(true); reload(); }).catch(() => undefined);
  const go2 = (to: number) => { setStep(to); setSaved(false); void save(to); document.querySelector("main")?.scrollTo({ top: 0 }); };
  const reached = mine?.step ?? 1;

  return (
    <div className="mt-6">
      {error && <ErrorNote error={error} />}
      <ol className="flex flex-wrap gap-1.5" aria-label="Steps">
        {DELIVERANCE_STEPS.map((n, i) => (
          <li key={n}><button onClick={() => { setStep(i + 1); setSaved(false); }} aria-current={step === i + 1 ? "step" : undefined} className={`rounded-full border px-3 py-1 text-xs ${step === i + 1 ? "border-gold/60 text-gold" : i + 1 <= reached ? "border-line/25 text-ivory/80" : "border-line/10 text-ivory/45 hover:text-ivory/70"}`}>{i + 1}. {n}</button></li>
        ))}
      </ol>

      <section className="mt-6 rounded-xl border border-line/10 bg-obsidian/30 p-5">
        <p className="meta">Step {step} of 7</p>
        <h2 className="font-serif text-3xl text-ivory">{DELIVERANCE_STEPS[step - 1]}</h2>

        {step === 1 && <p className="mt-3 text-sm leading-relaxed text-ivory/80">{s.understanding}</p>}

        {step === 2 && (
          <ul className="mt-3 space-y-4">{s.refs.map((r) => <li key={r.ref}><p className="font-serif text-lg text-ivory">{r.ref}</p><p className="text-sm text-ivory/65">{r.why}</p><div className="mt-2"><p className="meta mb-1">In your own translation</p><Passage refStr={r.ref} /></div></li>)}</ul>
        )}

        {step === 3 && (
          <div className="mt-3 space-y-3 text-sm leading-relaxed text-ivory/80">
            <p>Find a quiet place and a few minutes. You do not need any particular words or posture. Honesty matters more than form.</p>
            <p>{s.prep}</p>
          </div>
        )}

        {step === 4 && (
          <div className="mt-3 space-y-4">
            <div><p className="meta">A simple prayer, written for this app (not an ancient text)</p><p className="mt-1 font-serif text-xl italic leading-relaxed text-parchment">{s.prayer}</p></div>
            <div><p className="meta mb-1">Historical prayers and scriptures to pray or recite</p>
              <ul className="space-y-1.5">{starts.map((id) => { const e = entryById(id); return e && <li key={id}><button onClick={() => go(`entry/${id}`)} className="w-full rounded-lg border border-line/10 px-3 py-2 text-left hover:border-gold/30"><span className="font-serif text-lg text-ivory">{e.title}</span><span className="ml-2 text-xs text-ivory/50">{e.citation}</span></button></li>; })}</ul>
              <p className="mt-2 text-xs text-ivory/50">Each opens with its source, meaning and a spoken version you can follow.</p></div>
          </div>
        )}

        {step === 5 && (
          <div className="mt-3">
            <p className="text-sm leading-relaxed text-ivory/80">{s.commit}</p>
            <textarea value={commit} onChange={(e) => { setCommit(e.target.value); setSaved(false); }} rows={4} aria-label="Your commitment" placeholder="In your own words. Small and specific is better than large." className={`${inputCls} mt-3 w-full`} />
            <div className="mt-2 flex items-center gap-3"><Button onClick={() => void save(5, { commitment: commit.trim() })}>Save commitment</Button>{saved && <span className="inline-flex items-center gap-1 text-xs text-gold"><Check className="h-3 w-3" />Saved on this computer</span>}</div>
            <p className="mt-2 text-xs text-ivory/50">Private. Encrypted with your passphrase if you use the vault. You can change it any time.</p>
          </div>
        )}

        {step === 6 && (
          <div className="mt-3 space-y-3 text-sm leading-relaxed text-ivory/80">
            <p>Restoration is gradual, and not a moment you can schedule. These questions are for reflection, and you can take them to your journal.</p>
            <ul className="list-disc space-y-1.5 pl-5">{s.restore.map((q) => <li key={q}>{q}</li>)}</ul>
            <Button onClick={() => go("reflection")}>Open my journal</Button>
          </div>
        )}

        {step === 7 && (
          <div className="mt-3 space-y-3 text-sm leading-relaxed text-ivory/80">
            <p className="rounded-md border border-bronze/30 bg-charcoal/40 p-3">{s.support}</p>
            <p>You can return to this pathway at any time. Your progress is saved privately.</p>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => void save(7, { complete: true })}>{mine?.completedAt ? "Completed. Mark again" : "Mark this journey complete"}</Button>
              <Button onClick={() => go("deliverance")}>Other pathways</Button>
            </div>
            {mine?.completedAt && <p className="text-xs text-gold">Completed {mine.completedAt.slice(0, 10)}.</p>}
          </div>
        )}
      </section>

      <div className="mt-4 flex justify-between">
        <Button onClick={() => step > 1 && setStep(step - 1)} disabled={step === 1}>Back</Button>
        {step < 7 && <Button onClick={() => go2(step + 1)}>Continue</Button>}
      </div>
    </div>
  );
}
