#!/usr/bin/env python3
"""Builds resources/lexicon/strongs.json from the Open Scriptures Strong's dictionaries
(https://github.com/openscriptures/strongs; Strong's Exhaustive Concordance, 1890, with JSON compilation by Open Scriptures, CC-BY-SA).
Usage: build-lexicon.py <strongs-hebrew-dictionary.js> <strongs-greek-dictionary.js> <out.json>"""
import json, sys
def load(p):
    t = open(p, encoding="utf8").read(); a = t.index("= {") + 2; b = t.rindex("};") + 1
    return json.loads(t[a:b])
heb, grk, out = load(sys.argv[1]), load(sys.argv[2]), sys.argv[3]
entries = []
for k, v in heb.items():
    aramaic = v.get("derivation", "").startswith("(Aramaic)")
    entries.append(dict(strongs=k, language="aramaic" if aramaic else "hebrew", lemma=v["lemma"], transliteration=v.get("xlit"), pronunciation=v.get("pron"),
        definition=(v.get("strongs_def", "").strip("{} ") + (f" — KJV: {v['kjv_def']}" if v.get("kjv_def") else "")).strip(), derivation=v.get("derivation")))
for k, v in grk.items():
    entries.append(dict(strongs=k, language="greek", lemma=v["lemma"], transliteration=v.get("translit"),
        definition=(v.get("strongs_def", "").strip() + (f" — KJV: {v['kjv_def']}" if v.get("kjv_def") else "")).strip(), derivation=v.get("derivation")))
entries.sort(key=lambda e: (e["strongs"][0], int(e["strongs"][1:])))
json.dump(dict(source="Strong's Exhaustive Concordance (James Strong, 1890; public domain), JSON compilation by Open Scriptures, https://github.com/openscriptures/strongs",
    license="Strong's text: public domain. Open Scriptures compilation: CC-BY-SA (attribution and share-alike apply to this data file)", entries=entries), open(out, "w", encoding="utf8"), ensure_ascii=False)
print(len(entries), "entries")
