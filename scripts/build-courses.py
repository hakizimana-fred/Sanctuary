#!/usr/bin/env python3
"""Compiles content/courses/*.txt into resources/courses/<name>.json (an array of course objects the importer accepts).

Source format (see content/courses/README.md):
  === course <dept>/<slug>
  source: ... / license: ... / sample: false
  objectives:
   - ...
  @overview            (markdown until next marker)
  === lesson <title>
  refs: John 1:1-5; Genesis 1:1
  @context / @notes / @sources / @body   (markdown blocks)
  === quiz <title> | lesson=<0-based, optional> | kind=quiz|exam
  Q: prompt / A: wrong choice / A*: correct choice / E: explanation   (repeat)
  === cards
  front :: back
  === assignment <title>
  prompt text
"""
import json, re, sys, glob, os
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
def blocks(lines):
    """Splits a section into {meta lines} and {@marker: text}."""
    meta, cur, out = [], None, {}
    for l in lines:
        m = re.match(r"@(\w+)\s*$", l)
        if m: cur = m.group(1); out[cur] = []; continue
        (out[cur] if cur else meta).append(l)
    return meta, {k: "\n".join(v).strip() for k, v in out.items()}
def parse(path):
    text = open(path, encoding="utf8").read()
    secs = re.split(r"^=== ", text, flags=re.M)[1:]
    courses, cur = [], None
    for s in secs:
        head, *body = s.split("\n"); kind, _, arg = head.partition(" ")
        if kind == "course":
            meta, b = blocks(body)
            cur = dict(slug=arg.strip(), sample=False, source="", license="", overview=b.get("overview", ""), objectives=[], lessons=[], quizzes=[], flashcards=[], assignments=[])
            inobj = False
            for l in meta:
                if l.startswith("objectives:"): inobj = True; continue
                if inobj and l.strip().startswith("- "): cur["objectives"].append(l.strip()[2:]); continue
                m = re.match(r"(source|license|sample):\s*(.*)", l)
                if m: inobj = False; cur[m.group(1)] = (m.group(2).strip() == "true") if m.group(1) == "sample" else m.group(2).strip()
            courses.append(cur)
        elif kind == "lesson":
            meta, b = blocks(body); refs = []
            for l in meta:
                if l.startswith("refs:"): refs = [r.strip() for r in l[5:].split(";") if r.strip()]
            cur["lessons"].append(dict(title=arg.strip(), body=b.get("body", ""), scriptureRefs=refs, historicalContext=b.get("context"), academicNotes=b.get("notes"), sources=b.get("sources")))
        elif kind == "quiz":
            parts = [p.strip() for p in arg.split("|")]; q = dict(title=parts[0], kind="quiz", questions=[])
            for p in parts[1:]:
                k, _, v = p.partition("=")
                if k == "lesson": q["lessonIndex"] = int(v)
                if k == "kind": q["kind"] = v
            item = None
            for l in body:
                m = re.match(r"(Q|A\*?|E):\s*(.*)", l)
                if not m: continue
                t, v = m.groups()
                if t == "Q": item = dict(prompt=v, choices=[], answerIndex=-1, explanation=""); q["questions"].append(item)
                elif t == "E": item["explanation"] = v
                else:
                    if t == "A*": item["answerIndex"] = len(item["choices"])
                    item["choices"].append(v)
            for it in q["questions"]: assert 0 <= it["answerIndex"] < len(it["choices"]) and len(it["choices"]) >= 2, f"{path}: bad question {it['prompt']}"
            cur["quizzes"].append(q)
        elif kind == "cards":
            for l in body:
                if " :: " in l: f, _, k = l.partition(" :: "); cur["flashcards"].append(dict(front=f.strip(), back=k.strip()))
        elif kind == "assignment":
            cur["assignments"].append(dict(title=arg.strip(), prompt="\n".join(body).strip()))
        else: sys.exit(f"{path}: unknown section '{kind}'")
    for c in courses:
        assert c["source"] and c["license"], f"{c['slug']}: source/license required"
    return courses
for f in sorted(glob.glob(os.path.join(root, "content/courses/*.txt"))):
    cs = parse(f); out = os.path.join(root, "resources/courses", os.path.basename(f)[:-4] + ".json")
    json.dump(cs, open(out, "w", encoding="utf8"), ensure_ascii=False, indent=1)
    print(os.path.basename(out), len(cs), "courses,", sum(len(c["lessons"]) for c in cs), "lessons")
