# Course import format

Import with **Theology Academy → Import course content…**. One JSON file per course.

```jsonc
{
  "slug": "biblical-studies/introduction-to-the-bible", // must match an existing course (shown in the tree; slug = department/slugified-title)
  "sample": false,                      // true marks the content as development sample data
  "source": "Author, Title, Publisher",  // REQUIRED: provenance
  "license": "CC-BY-4.0",               // REQUIRED: you must have the right to use the material
  "overview": "Markdown…",
  "objectives": ["…"],
  "lessons": [{ "title": "", "body": "Markdown", "scriptureRefs": ["John 1:1-5"], "historicalContext": "", "academicNotes": "", "sources": "" }],
  "quizzes": [{ "title": "", "kind": "quiz|exam", "lessonIndex": 0, "questions": [{ "prompt": "", "choices": ["",""], "answerIndex": 0, "explanation": "" }] }],
  "flashcards": [{ "front": "", "back": "" }],
  "assignments": [{ "title": "", "prompt": "" }]
}
```

Re-importing a course replaces its imported lessons, quizzes, cards and assignments. Lesson completion, personal notes and AI-generated quizzes/cards are kept.
A short development sample lives in `resources/courses/SAMPLE-introduction-to-the-bible.json`.
