"use client";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/ui";
import { CardsView, CourseView, LessonView, QuizView, Tree } from "@/features/academy/views";
import { call } from "@/lib/rpc";
import { useApp } from "@/stores/app";

type View = { k: "tree" } | { k: "course"; id: number } | { k: "lesson"; id: number; idx: number } | { k: "quiz"; id: number; course: number } | { k: "cards"; id: number };

export default function AcademyPage() {
  const [v, setV] = useState<View>({ k: "tree" });
  const [title, setTitle] = useState("");
  const intent = useApp((s) => s.courseId);
  useEffect(() => { if (intent) { setV({ k: "course", id: intent }); useApp.getState().set({ courseId: null }); } }, [intent]);
  const cid = v.k === "tree" ? 0 : v.k === "quiz" ? v.course : v.id;
  useEffect(() => { if (cid) call<{ title: string }>("academy.course", { id: cid }).then((c) => setTitle(c.title)).catch(() => {}); }, [cid]);
  const toCourse = () => setV({ k: "course", id: cid });
  return (
    <>
      {v.k === "tree" && <PageHeader title="Theology Academy" meta="Eight departments" subtitle="A structured curriculum with lessons, quizzes, flashcards, examinations and a local AI tutor. Content is imported from real, licensed material." />}
      {v.k === "tree" && <Tree openCourse={(id) => setV({ k: "course", id })} />}
      {v.k === "course" && <CourseView id={v.id} back={() => setV({ k: "tree" })} openLesson={(idx) => setV({ k: "lesson", id: v.id, idx })} openQuiz={(q) => setV({ k: "quiz", id: q, course: v.id })} openCards={() => setV({ k: "cards", id: v.id })} />}
      {v.k === "lesson" && <LessonView courseId={v.id} idx={v.idx} courseTitle={title} back={toCourse} openQuiz={(q) => setV({ k: "quiz", id: q, course: v.id })} />}
      {v.k === "quiz" && <QuizView id={v.id} back={toCourse} />}
      {v.k === "cards" && <CardsView courseId={v.id} back={toCourse} />}
    </>
  );
}
