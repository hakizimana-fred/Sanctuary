import { Hourglass } from "lucide-react";
import { SECTIONS } from "@/lib/sections";
import { EmptyState, PageHeader } from "@/components/ui";

/** Honest "not built yet" screen: states the phase, shows no fake data. */
export function SectionPlaceholder({ id }: { id: string }) {
  const s = SECTIONS.find((x) => x.id === id)!;
  return (
    <>
      <PageHeader title={s.label} subtitle={s.summary} meta={`Phase ${s.phase} — not yet implemented`} />
      <EmptyState icon={Hourglass} title="This section is not built yet">
        It is scheduled for Phase {s.phase} in <code className="font-mono text-xs">ARCHITECTURE.md</code>. No placeholder content is shown so nothing here can be mistaken for real material.
      </EmptyState>
    </>
  );
}
