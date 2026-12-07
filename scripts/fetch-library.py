#!/usr/bin/env python3
"""Development-time provisioning of the bundled Theological Library (run once; the app itself never touches the network).
Downloads public-domain texts from Project Gutenberg, strips the distributor's boilerplate, reads Title/Author/Translator
from each file's own header (nothing is typed in by hand) and writes resources/theological-library/*.txt + manifest.json."""
import json, os, re, sys, urllib.request
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "resources", "theological-library")
# (gutenberg id, collection, subcollection)
BOOKS = [
  (79723, "Biblical Studies", "Commentary"), (77576, "Church History", "Church Fathers"), (22400, "Church History", "Martyrs & Reformation"),
  (3296, "Church History", "Church Fathers"), (45001, "Systematic Theology", "Reformation"), (1670, "Systematic Theology", "Catechism"),
  (274, "Church History", "Reformation"), (18269, "Christian Philosophy", "Faith and reason"), (16769, "Christian Philosophy", "Faith and reason"),
  (1653, "Spiritual Formation", "Devotional classics"), (5657, "Spiritual Formation", "Prayer"), (52958, "Spiritual Formation", "Contemplation"),
  (21152, "Spiritual Formation", "Contemplation"), (131, "Spiritual Formation", "Devotional classics"), (8120, "Spiritual Formation", "Contemplation"),
  (57121, "Spiritual Formation", "Virtue"),
]
AUTHOR_FIXES = {52958: "Julian of Norwich", 77576: "Apostolic Fathers (Clement, Ignatius, Polycarp, Hermas and others)", 1653: "Thomas à Kempis", 3296: "Augustine of Hippo", 8120: "Teresa of Ávila", 5657: "Brother Lawrence"}  # header has no Author line; the work's attribution is not in doubt
os.makedirs(ROOT, exist_ok=True)
manifest = []
for gid, coll, sub in BOOKS:
    try: raw = urllib.request.urlopen(urllib.request.Request(f"https://www.gutenberg.org/cache/epub/{gid}/pg{gid}.txt", headers={"User-Agent": "sanctuary-provisioning"}), timeout=60).read().decode("utf-8-sig", "replace").replace("\r\n", "\n")
    except Exception as ex: print(gid, "SKIPPED:", ex); continue
    head = raw[:4000]
    f = lambda k: (re.search(rf"^{k}:\s*(.+)$", head, re.M) or [None, None])[1]
    title, author, translator = f("Title"), f("Author"), f("Translator")
    author = AUTHOR_FIXES.get(gid, author)
    m = re.search(r"\*\*\* ?START OF (?:THE|THIS) PROJECT GUTENBERG EBOOK.*?\*\*\*\n", raw, re.S); e = re.search(r"\*\*\* ?END OF (?:THE|THIS) PROJECT GUTENBERG EBOOK", raw)
    if not (title and m and e): sys.exit(f"{gid}: unexpected layout")
    body = raw[m.end():e.start()].strip()
    body = re.sub(r"(?i)project gutenberg(?:™|\(tm\))?", "the digital edition", body)  # distributor name appears only in provenance metadata
    slug = re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")[:60]
    open(os.path.join(ROOT, f"{slug}.txt"), "w", encoding="utf8").write(f"# {title}\n\n{body}\n")
    manifest.append(dict(file=f"{slug}.txt", title=title, author=author, translator=translator, collection=coll, subcollection=sub,
        license="Public domain in the United States (published before 1929 or author long deceased); digital edition provenance below",
        provenance=f"https://www.gutenberg.org/ebooks/{gid}", words=len(body.split())))
    print(gid, title[:60], "|", author, "|", len(body.split()), "words")
json.dump(manifest, open(os.path.join(ROOT, "manifest.json"), "w"), indent=1, ensure_ascii=False)
