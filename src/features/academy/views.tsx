"use client";
import { GraduationCap, Sparkles } from "lucide-react";
import { useState } from "react";
import { ChatPanel } from "@/components/ai/ChatPanel";
import { Passage } from "@/components/scripture/Passage";
import { Button, EmptyState, ErrorNote, GlassPanel, Markdown, Spinner, SplitView, Tabs, inputCls } from "@/components/ui";
import { call } from "@/lib/rpc";
import { useAsync } from "@/lib/useAsync";

export interface CourseSummary { id: number; title: string; status: string; isSample: number; lessons: number; completed: number }
export interface Dept { id: number; name: string; courses: CourseSummary[] }
interface Course {
  id: number; title: string; overview: string; objectives: string[]; status: string; isSample: number; source: string | null; license: string | null;
  lessons: { idx: number; title: string; done: number }[];
  quizzes: { id: number; title: string; kind: string; origin: string; lessonIdx: number | null; n: number; best: number | null }[];
  assignments: { id: number; title: string; prompt: string; response: string; done: number }[];
  dueCards: number; totalCards: number; note: string;
}

export function Tree({ openCourse }: { openCourse: (id: number) => void }) {
  const { data, error, reload } = useAsync(() => call<Dept[]>("academy.tree"), []);
  const [err, setErr] = useState<string | null>(null);
  return (
    <>
      <div className="mb-4 flex items-center gap-3">
        <Button variant="primary" onClick={async () => { try { const id = await call<number | null>("academy.import"); reload(); if (id) openCourse(id); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); } }}>Import course content…</Button>
        <span className="text-xs text-ivory/50">Courses ship with the app and work offline. You can add your own course files too (see docs/COURSE_FORMAT.md).</span>
      </div>
      <ErrorNote error={error ?? err} />
      <div className="grid gap-5 xl:grid-cols-2">
        {data?.map((d) => (
          <GlassPanel key={d.id} className="p-5">
            <h2 className="font-serif text-xl">{d.name}</h2>
            <ul className="mt-3 divide-y divide-line/10">
              {d.courses.map((c) => (
                <li key={c.id}><button onClick={() => openCourse(c.id)} className="flex w-full items-center justify-between gap-3 py-2 text-left text-sm hover:text-gold">
                  <span>{c.title}</span>
                  <span className="meta shrink-0">{c.status === "empty" ? "import a course file" : c.lessons === 0 ? "syllabus" : `${c.completed}/${c.lessons}${c.isSample ? " · sample" : ""}`}</span>
                </button></li>
              ))}
            </ul>
          </GlassPanel>
        ))}
      </div>
    </>
  );
}

export function CourseView({ id, back, openLesson, openQuiz, openCards }: { id: number; back: () => void; openLesson: (idx: number) => void; openQuiz: (id: number) => void; openCards: () => void }) {
  const { data: c, error, reload } = useAsync(() => call<Course>("academy.course", { id }), [id]);
  const [tab, setTab] = useState<"overview" | "tutor" | "notes">("overview");
  const [note, setNote] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  if (error) return <ErrorNote error={error} onRetry={reload} />;
  if (!c) return <Spinner />;
  const done = c.lessons.filter((l) => l.done).length;
  return (
    <>
      <button onClick={back} className="mb-3 text-xs text-ivory/50 hover:text-gold">← All courses</button>
      <h2 className="font-serif text-3xl">{c.title}</h2>
      {c.isSample ? <p className="mt-1 rounded border border-gold/30 bg-gold/5 px-3 py-1.5 text-xs text-gold">Development sample content — not production material.</p> : null}
      {c.status === "empty" ? (
        <div className="mt-5"><EmptyState icon={GraduationCap} title="No content imported for this course">
          Import a course file whose <code className="font-mono text-xs">slug</code> matches this course. Nothing is generated or invented here. The AI tutor is still available for general questions.
          <div className="mt-3"><Button variant="primary" onClick={async () => { try { await call("academy.import"); reload(); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); } }}>Import course content…</Button></div>
        </EmptyState><ErrorNote error={err} />
          <div className="mt-5 h-[28rem]"><ChatPanel scope="tutor" scopeKey={`course-${id}`} profile="scholar" profiles={["scholar", "companion"]} context={`The student is studying the course "${c.title}" but no course material has been imported. Answer generally and say so.`} className="h-full" /></div></div>
      ) : (
        <>
          <p className="mt-1 font-mono text-[11px] text-ivory/40">Source: {c.source} · Licence: {c.license}</p>
          <div className="mt-3 h-1 max-w-md rounded bg-charcoal"><div className="h-1 rounded bg-gold/70" style={{ width: `${c.lessons.length ? (done / c.lessons.length) * 100 : 0}%` }} /></div>
          <p className="mt-1 text-xs text-ivory/50">{done} of {c.lessons.length} lessons complete</p>
          <div className="mt-5"><Tabs tabs={[{ id: "overview", label: "Course" }, { id: "tutor", label: "AI tutor" }, { id: "notes", label: "My notes" }]} value={tab} onChange={setTab} /></div>
          {tab === "overview" && (
            <div className="grid gap-5 lg:grid-cols-2">
              <div className="space-y-4">
                {c.overview && <Markdown text={c.overview} />}
                {c.objectives.length > 0 && <div><p className="meta mb-1">Learning objectives</p><ul className="list-disc pl-5 text-sm text-ivory/80">{c.objectives.map((o, i) => <li key={i}>{o}</li>)}</ul></div>}
                <div><p className="meta mb-1">Lessons</p><ol className="space-y-1">{c.lessons.map((l) => <li key={l.idx}><button onClick={() => openLesson(l.idx)} className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm hover:bg-charcoal"><span className={`h-2 w-2 rounded-full ${l.done ? "bg-gold" : "border border-line/30"}`} />{l.idx + 1}. {l.title}</button></li>)}</ol></div>
              </div>
              <div className="space-y-4">
                <div><p className="meta mb-1">Quizzes & examinations</p>
                  {c.quizzes.length === 0 ? <p className="text-sm text-ivory/50">None yet. Open a lesson to generate a quiz with the Academic Examiner.</p> :
                    <ul className="space-y-1">{c.quizzes.map((q) => <li key={q.id}><button onClick={() => openQuiz(q.id)} className="w-full rounded px-2 py-1.5 text-left text-sm hover:bg-charcoal">{q.kind === "exam" ? "📝 Exam" : "Quiz"}: {q.title} <span className="meta ml-1">{q.n} q{q.origin === "ai" ? " · AI-generated" : ""}{q.best !== null ? ` · best ${q.best}%` : ""}</span></button></li>)}</ul>}
                </div>
                <div><p className="meta mb-1">Flashcards</p><Button disabled={c.totalCards === 0} onClick={openCards}>{c.totalCards === 0 ? "No cards" : `Review ${c.dueCards} due (${c.totalCards} total)`}</Button></div>
                {c.assignments.length > 0 && <div><p className="meta mb-1">Research assignments</p>{c.assignments.map((a) => <Assignment key={a.id} a={a} />)}</div>}
              </div>
            </div>
          )}
          {tab === "tutor" && <div className="h-[30rem]"><ChatPanel scope="tutor" scopeKey={`course-${id}`} profile="scholar" profiles={["scholar", "companion"]} context={`Course: ${c.title}\nOverview: ${c.overview}\nObjectives: ${c.objectives.join("; ")}\nLessons: ${c.lessons.map((l) => l.title).join("; ")}`} contextLabel={`course outline: ${c.title}`} className="h-full" /></div>}
          {tab === "notes" && <textarea value={note ?? c.note} onChange={(e) => setNote(e.target.value)} onBlur={async () => { if (note !== null) await call("academy.note", { courseId: id, body: note }); }} rows={14} placeholder="Personal notes for this course (saved when you click away)…" aria-label="Course notes" className={`${inputCls} max-w-2xl`} />}
        </>
      )}
    </>
  );
}

function Assignment({ a }: { a: Course["assignments"][number] }) {
  const [r, setR] = useState(a.response); const [done, setDone] = useState(!!a.done); const [saved, setSaved] = useState(false);
  return <div className="mb-3 rounded-lg border border-line/10 p-3"><p className="text-sm text-ivory">{a.title}</p><p className="text-xs text-ivory/55">{a.prompt}</p>
    <textarea value={r} onChange={(e) => { setR(e.target.value); setSaved(false); }} rows={4} aria-label={`Response: ${a.title}`} className={`${inputCls} mt-2`} />
    <div className="mt-2 flex items-center gap-3"><label className="text-xs"><input type="checkbox" checked={done} onChange={(e) => { setDone(e.target.checked); setSaved(false); }} className="mr-1 accent-[rgb(var(--gold))]" />Completed</label>
      <Button onClick={async () => { await call("assignment.save", { id: a.id, response: r, done }); setSaved(true); }}>Save</Button>{saved && <span className="text-xs text-gold">Saved</span>}</div></div>;
}

export function LessonView({ courseId, idx, back, openQuiz, courseTitle }: { courseId: number; idx: number; back: () => void; openQuiz: (id: number) => void; courseTitle: string }) {
  const { data: l, error } = useAsync(() => call<{ idx: number; title: string; body: string; refs: string[]; historicalContext: string | null; academicNotes: string | null; sources: string | null }>("academy.lesson", { courseId, idx }), [courseId, idx]);
  const [busy, setBusy] = useState<string | null>(null); const [msg, setMsg] = useState<string | null>(null); const [err, setErr] = useState<string | null>(null);
  const course = useAsync(() => call<Course>("academy.course", { id: courseId }), [courseId, msg]);
  if (error) return <ErrorNote error={error} />;
  if (!l) return <Spinner />;
  const done = course.data?.lessons.find((x) => x.idx === idx)?.done;
  const ai = async (label: string, ch: string, p: Record<string, unknown>, ok: string) => { setBusy(label); setErr(null); try { await call(ch, p); setMsg(ok); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); } setBusy(null); };
  const lessonCtx = `Course: ${courseTitle}\nLesson: ${l.title}\n\n${l.body}${l.historicalContext ? `\n\nHistorical context: ${l.historicalContext}` : ""}${l.academicNotes ? `\n\nAcademic notes: ${l.academicNotes}` : ""}`;
  return (
    <div className="flex h-[calc(100vh-9rem)] flex-col">
      <button onClick={back} className="mb-2 self-start text-xs text-ivory/50 hover:text-gold">← {courseTitle}</button>
      <SplitView id="lesson" left={
        <div className="max-w-2xl pb-10">
          <p className="meta">Lesson {idx + 1}</p><h2 className="mb-4 font-serif text-3xl">{l.title}</h2>
          <Markdown text={l.body} className="scripture !text-base" />
          {l.refs.length > 0 && <div className="mt-5 space-y-2"><p className="meta">Scripture references</p>{l.refs.map((r) => <Passage key={r} refStr={r} compact />)}</div>}
          {l.historicalContext && <div className="mt-5"><p className="meta mb-1">Historical context</p><Markdown text={l.historicalContext} /></div>}
          {l.academicNotes && <div className="mt-5"><p className="meta mb-1">Academic notes</p><Markdown text={l.academicNotes} /></div>}
          {l.sources && <p className="mt-5 font-mono text-[11px] text-ivory/40">Sources: {l.sources}</p>}
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <Button variant={done ? "default" : "primary"} onClick={async () => { await call("academy.completeLesson", { courseId, idx, done: !done }); setMsg(String(Date.now())); }}>{done ? "Mark incomplete" : "Mark complete"}</Button>
            <Button disabled={!!busy} onClick={() => ai("quiz", "quiz.generate", { courseId, lessonIdx: idx }, "Quiz generated (marked AI-generated) — find it on the course page.")}><Sparkles className="mr-1 inline h-3.5 w-3.5" />{busy === "quiz" ? "Generating…" : "Generate quiz"}</Button>
            <Button disabled={!!busy} onClick={() => ai("cards", "flashcards.generate", { courseId, lessonIdx: idx }, "Flashcards added (marked AI-generated).")}>{busy === "cards" ? "Generating…" : "Generate flashcards"}</Button>
            {course.data?.quizzes.filter((q) => q.lessonIdx === idx).map((q) => <Button key={q.id} onClick={() => openQuiz(q.id)}>{q.title}</Button>)}
          </div>
          {msg && !/^\d+$/.test(msg) && <p className="mt-2 text-xs text-gold">{msg}</p>}<div className="mt-2"><ErrorNote error={err} /></div>
          <div className="mt-4 flex gap-2">{idx > 0 && <span className="text-xs text-ivory/40">Use the course page to switch lessons.</span>}</div>
        </div>
      } right={<ChatPanel scope="tutor" scopeKey={`lesson-${courseId}-${idx}`} profile="scholar" profiles={["scholar", "companion", "examiner"]} context={lessonCtx} contextLabel={`lesson “${l.title}”`} quick={["Explain this lesson simply", "What are the key terms?", "Quiz me on this lesson"]} className="h-full" />} />
    </div>
  );
}

export function QuizView({ id, back }: { id: number; back: () => void }) {
  const { data, error, reload } = useAsync(() => call<{ quiz: { id: number; title: string; kind: string; origin: string }; questions: { id: number; prompt: string; choices: string[]; answerIdx: number; explanation: string | null }[]; attempts: { score: number; total: number; takenAt: string }[] }>("quiz.get", { id }), [id]);
  const [ans, setAns] = useState<Record<number, number>>({}); const [submitted, setSubmitted] = useState(false);
  if (error) return <ErrorNote error={error} />;
  if (!data) return <Spinner />;
  const score = data.questions.filter((q) => ans[q.id] === q.answerIdx).length;
  return (
    <div className="max-w-2xl">
      <button onClick={back} className="mb-3 text-xs text-ivory/50 hover:text-gold">← Back</button>
      <h2 className="font-serif text-2xl">{data.quiz.title}</h2>
      {data.quiz.origin === "ai" && <p className="mt-1 text-xs text-gold">AI-generated from the lesson text — review answers critically.</p>}
      <ol className="mt-5 space-y-5">{data.questions.map((q, qi) => (
        <li key={q.id}><p className="text-sm">{qi + 1}. {q.prompt}</p>
          <div className="mt-2 space-y-1">{q.choices.map((c, ci) => {
            const right = submitted && ci === q.answerIdx; const wrong = submitted && ans[q.id] === ci && ci !== q.answerIdx;
            return <label key={ci} className={`flex cursor-pointer items-center gap-2 rounded border px-3 py-1.5 text-sm ${right ? "border-gold/60 bg-gold/10" : wrong ? "border-red-400/40" : "border-line/10 hover:bg-charcoal"}`}><input type="radio" name={`q${q.id}`} disabled={submitted} checked={ans[q.id] === ci} onChange={() => setAns((a) => ({ ...a, [q.id]: ci }))} className="accent-[rgb(var(--gold))]" />{c}</label>;
          })}</div>
          {submitted && q.explanation && <p className="mt-1 text-xs text-ivory/60">{q.explanation}</p>}</li>))}</ol>
      {!submitted ? <Button className="mt-5" variant="primary" disabled={Object.keys(ans).length < data.questions.length} onClick={async () => { setSubmitted(true); await call("quiz.submit", { quizId: id, score, total: data.questions.length }); reload(); }}>Submit</Button>
        : <div className="mt-5 flex items-center gap-3"><p className="font-serif text-xl">{score} / {data.questions.length}</p><Button onClick={() => { setAns({}); setSubmitted(false); }}>Retake</Button>{data.quiz.origin === "ai" && <Button variant="danger" onClick={async () => { await call("quiz.delete", { id }); back(); }}>Delete this AI quiz</Button>}</div>}
      {data.attempts.length > 0 && <p className="mt-4 font-mono text-[11px] text-ivory/40">Previous: {data.attempts.map((a) => `${a.score}/${a.total}`).join(", ")}</p>}
    </div>
  );
}

export function CardsView({ courseId, back }: { courseId: number; back: () => void }) {
  const { data, error, reload } = useAsync(() => call<{ id: number; front: string; back: string; origin: string }[]>("flashcards.due", { courseId }), [courseId]);
  const [flip, setFlip] = useState(false);
  if (error) return <ErrorNote error={error} />;
  if (!data) return <Spinner />;
  const c = data[0];
  return (
    <div className="max-w-lg">
      <button onClick={back} className="mb-3 text-xs text-ivory/50 hover:text-gold">← Back</button>
      {!c ? <EmptyState icon={GraduationCap} title="All caught up">No cards are due. Intervals grow as you answer correctly.</EmptyState> : (
        <>
          <p className="meta mb-2">{data.length} due{c.origin === "ai" ? " · AI-generated card" : ""}</p>
          <button onClick={() => setFlip(true)} className="glass flex min-h-[12rem] w-full items-center justify-center rounded-xl p-6 text-center font-serif text-xl">{flip ? c.back : c.front}</button>
          {!flip ? <p className="mt-3 text-xs text-ivory/50">Click the card to reveal the answer.</p> : (
            <div className="mt-4 flex gap-2">{[["Again", 0], ["Hard", 1], ["Good", 2], ["Easy", 3]].map(([l, g]) => <Button key={l} onClick={async () => { await call("flashcards.review", { id: c.id, grade: g }); setFlip(false); reload(); }}>{l}</Button>)}</div>
          )}
        </>
      )}
    </div>
  );
}
