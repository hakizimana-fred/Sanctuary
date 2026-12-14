"use client";
import { Passage } from "@/components/scripture/Passage";
import { GlassPanel, Markdown } from "@/components/ui";
import type { ModuleLayoutProps } from "./ModuleLayout";
import type { Topic } from "./topics";
import type { Article, Lens, ObsModule, Section } from "./types";

/** Original topic markup, unchanged, expressed as panels for the shared layout. */
export function topicProps(t: Topic): ModuleLayoutProps {
  return {
    id: t.id, title: t.title, summary: t.summary,
    panels: {
      foundation: <div className="grid max-w-3xl gap-3">{t.refs.map((r) => <Passage key={r} refStr={r} compact />)}</div>,
      history: <p className="max-w-2xl text-sm leading-relaxed text-ivory/80">{t.historical}</p>,
      traditions: <div className="grid max-w-4xl gap-3 md:grid-cols-2">{t.perspectives.map((p) => <GlassPanel key={p.tradition} className="p-4"><p className="meta mb-1">{p.tradition}</p><p className="text-sm text-ivory/80">{p.view}</p></GlassPanel>)}</div>,
      scholarship: <p className="max-w-2xl text-sm leading-relaxed text-ivory/80">{t.scholarship}</p>,
      debates: <div className="max-w-3xl space-y-4">{t.debates.map((d) => <Debate key={d.question} {...d} />)}</div>,
      reflect: <ul className="max-w-2xl list-disc space-y-2 pl-5 text-sm text-ivory/80">{t.reflection.map((q) => <li key={q}>{q}</li>)}</ul>,
    },
    ai: { scopeKey: t.id, context: `Topic: ${t.title}. Key Scripture references: ${t.refs.join("; ")}. Remind the user where claims are interpretive.`, contextLabel: `topic: ${t.title}`, quick: [`Compare how traditions understand ${t.title.toLowerCase()}`, "Where do scholars disagree?", "What does the Bible not say here?"] },
  };
}

const Debate = ({ question, positions }: { question: string; positions: string[] }) => <GlassPanel className="p-4"><h3 className="font-serif text-lg">{question}</h3><ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ivory/75">{positions.map((p) => <li key={p}>{p}</li>)}</ul></GlassPanel>;
const H = ({ children }: { children: React.ReactNode }) => <h3 className="font-serif text-xl text-ivory">{children}</h3>;
const Arts = ({ s, lens }: { s: Section; lens: Lens }) => <>{s.articles.filter((a: Article) => a.lens === lens).map((a) => <div key={a.id}><h4 className="mb-1 font-serif text-base text-gold">{a.title}</h4><Markdown text={a.body} className="text-sm leading-relaxed text-ivory/80" /></div>)}</>;
const Wrap = ({ children }: { children: React.ReactNode }) => <div className="max-w-3xl space-y-8">{children}</div>;
const Sec = ({ title, children }: { title: string; children: React.ReactNode }) => <section className="space-y-4"><H>{title}</H>{children}</section>;

/** Maps a deep module onto the same seven panels. Each tab carries that lens's articles, per section, as plain headings. */
export function deepProps(m: ObsModule): ModuleLayoutProps {
  const d = m.deep!;
  const digest = d.sections.map((s) => `## ${s.title} — ${s.kicker}\nScripture: ${s.scripture.map((x) => x.ref).join("; ")}\nTopics: ${s.articles.map((a) => a.title).join("; ")}\nReference works: ${s.references.map((r) => r.cite.split(/[(,]/)[0].trim()).join("; ")}`).join("\n");
  return {
    id: m.id, title: m.title, summary: m.tagline,
    panels: {
      foundation: (
        <Wrap>
          <Markdown text={d.introduction} className="text-sm leading-relaxed text-ivory/80" />
          <GlassPanel className="p-4"><p className="meta mb-2">{d.stance.title}</p><ul className="list-disc space-y-1.5 pl-5 text-sm text-ivory/75">{d.stance.points.map((p) => <li key={p}>{p}</li>)}</ul></GlassPanel>
          {d.sections.map((s) => (
            <Sec key={s.id} title={s.title}>
              <p className="meta">{s.kicker}</p>
              <Markdown text={s.intro} className="text-sm leading-relaxed text-ivory/80" />
              <ul className="list-disc space-y-1 pl-5 text-sm text-ivory/70">{s.objectives.map((o) => <li key={o}>{o}</li>)}</ul>
              <Arts s={s} lens="text" />
              <div className="grid gap-3">{s.scripture.map((v) => <div key={v.ref}><Passage refStr={v.ref} compact /><p className="mt-1 pl-1 text-xs text-ivory/50">{v.note}</p></div>)}</div>
            </Sec>
          ))}
        </Wrap>
      ),
      history: <Wrap>{d.sections.map((s) => <Sec key={s.id} title={s.title}><p className="text-sm leading-relaxed text-ivory/80">{s.historical}</p><Arts s={s} lens="history" /></Sec>)}</Wrap>,
      traditions: <div className="max-w-4xl space-y-8">{d.sections.map((s) => <Sec key={s.id} title={s.title}><div className="max-w-3xl space-y-4"><Arts s={s} lens="theology" /></div><div className="grid gap-3 md:grid-cols-2">{s.interpretations.map((p) => <GlassPanel key={p.tradition} className="p-4"><p className="meta mb-1">{p.tradition}</p><p className="text-sm text-ivory/80">{p.view}</p></GlassPanel>)}</div></Sec>)}</div>,
      scholarship: (
        <Wrap>
          <p className="rounded-md border border-line/10 bg-charcoal/40 px-4 py-2 text-xs text-ivory/60">Sources are pointers for verification, not quotations. Check editions and page references yourself; “In your Library” items are bundled offline.</p>
          {d.sections.map((s) => (
            <Sec key={s.id} title={s.title}>
              <Arts s={s} lens="scholarship" />
              {s.glossary && <dl className="grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">{s.glossary.map((g) => <div key={g.term} className="contents"><dt className="font-mono text-xs text-gold">{g.term}</dt><dd className="text-ivory/75">{g.def}</dd></div>)}</dl>}
              <ul className="space-y-1.5">{s.references.map((r) => <li key={r.cite} className="rounded-md border border-line/10 bg-obsidian/40 px-3 py-2 text-sm text-ivory/85">{r.cite}<span className="mt-0.5 block text-[11px] text-ivory/45">{r.kind}{r.access === "in-library" ? " · in your Library" : r.access === "public-domain" ? " · public domain / open" : ""}{r.note ? ` · ${r.note}` : ""}</span></li>)}</ul>
            </Sec>
          ))}
        </Wrap>
      ),
      debates: <div className="max-w-3xl space-y-4">{d.debates.map((x) => <Debate key={x.question} {...x} />)}</div>,
      reflect: <Wrap>{d.sections.map((s) => <Sec key={s.id} title={s.title}><Arts s={s} lens="pastoral" /><ul className="list-disc space-y-2 pl-5 text-sm text-ivory/80">{s.questions.map((q) => <li key={q}>{q}</li>)}</ul></Sec>)}</Wrap>,
    },
    ai: { scopeKey: `module:${m.id}`, profile: m.id === "witchcraft" ? "discernment" : "scholar", context: `${d.tutorRules}\n\nModule: ${m.title}.\n${digest}`.slice(0, 5000), contextLabel: `module: ${m.title}`, quick: d.tutorQuestions.slice(0, 3), suggestions: d.tutorQuestions },
  };
}
