#!/usr/bin/env python3
"""Converts the World English Bible USFM zip from ebible.org into resources/bible/WEB.tsv (66 canonical books).
Only markup is removed (Strong's tags, footnotes, headings); the wording is untouched, as the WEB licence requires.
Usage: build-web-bible.py <eng-web_usfm-dir> <out.tsv>"""
import re, sys, glob, os
src, out = sys.argv[1], sys.argv[2]
BOOKS = """GEN Genesis|EXO Exodus|LEV Leviticus|NUM Numbers|DEU Deuteronomy|JOS Joshua|JDG Judges|RUT Ruth|1SA 1 Samuel|2SA 2 Samuel|1KI 1 Kings|2KI 2 Kings|1CH 1 Chronicles|2CH 2 Chronicles|EZR Ezra|NEH Nehemiah|EST Esther|JOB Job|PSA Psalms|PRO Proverbs|ECC Ecclesiastes|SNG Song of Solomon|ISA Isaiah|JER Jeremiah|LAM Lamentations|EZK Ezekiel|DAN Daniel|HOS Hosea|JOL Joel|AMO Amos|OBA Obadiah|JON Jonah|MIC Micah|NAM Nahum|HAB Habakkuk|ZEP Zephaniah|HAG Haggai|ZEC Zechariah|MAL Malachi|MAT Matthew|MRK Mark|LUK Luke|JHN John|ACT Acts|ROM Romans|1CO 1 Corinthians|2CO 2 Corinthians|GAL Galatians|EPH Ephesians|PHP Philippians|COL Colossians|1TH 1 Thessalonians|2TH 2 Thessalonians|1TI 1 Timothy|2TI 2 Timothy|TIT Titus|PHM Philemon|HEB Hebrews|JAS James|1PE 1 Peter|2PE 2 Peter|1JN 1 John|2JN 2 John|3JN 3 John|JUD Jude|REV Revelation""".split("|")
def clean(t):
    t = re.sub(r"\\f .*?\\f\*", "", t)            # footnotes
    t = re.sub(r"\\x .*?\\x\*", "", t)            # cross-reference notes
    t = re.sub(r"\\\+?w ([^|\\]*)\|[^\\]*\\\+?w\*", r"\1", t)  # \w word|strong="H1"\w*
    t = re.sub(r"\\\+?(wj|nd|add|tl|qt|sc|bd|it|em|k|ord|pn|sig|bk)\*?", "", t)  # inline char styles
    t = re.sub(r"\\[a-z0-9]+\*?", "", t)
    return re.sub(r"\s+", " ", t).strip()
rows, n = [], 0
for line in BOOKS:
    code, name = line.split(" ", 1)
    f = glob.glob(os.path.join(src, f"*-{code}eng-web.usfm"))
    if not f: sys.exit(f"missing {code}")
    ch, vs, buf = 0, 0, ""
    def flush():
        global buf, n
        if vs and buf.strip():
            rows.append(f"{name}\t{ch}\t{vs}\t{clean(buf)}"); n += 1
        buf = ""
    for l in open(f[0], encoding="utf8"):
        l = l.rstrip("\n")
        m = re.match(r"\\c (\d+)", l)
        if m: flush(); ch = int(m.group(1)); vs = 0; continue
        m = re.match(r"\\v (\d+)(?:-\d+)?\s*(.*)", l)
        if m: flush(); vs = int(m.group(1)); buf = m.group(2); continue
        if vs and re.match(r"\\(q\d?|m|mi|p|pi\d?|li\d?|nb|b|d)\b", l):
            buf += " " + re.sub(r"^\\[a-z0-9]+\s*", "", l)  # poetry/paragraph continuation inside a verse
        elif vs and not l.startswith("\\") : buf += " " + l
    flush()
hdr = "#abbr=WEB\n#name=World English Bible\n#language=en\n#license=Public domain (World English Bible, eBible.org; \"World English Bible\" is a trademark of eBible.org). Source: https://ebible.org/web/\n"
open(out, "w", encoding="utf8").write(hdr + "\n".join(rows) + "\n")
print(n, "verses")
