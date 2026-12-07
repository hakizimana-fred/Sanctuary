# The Sanctuary

Offline desktop theology, Scripture study and spiritual-formation terminal (Electron + Next.js static export + SQLite + local Ollama). See `ARCHITECTURE.md` for design decisions.

## Run

```bash
npm install
npm start                      # builds the static UI + main process, launches Electron (no dev server)
npm run dev                    # hot-reload UI (SANCTUARY_DEV=1)
npm run dist                   # release/*.AppImage and release/*.deb
scripts/run-e2e.sh             # 57-check smoke test against the real app (needs python3 for fixtures)
```

## First launch (fully offline; nothing to import)

Everything below is bundled in `resources/` and installed into the local SQLite database on first launch. Seeding is idempotent: a restart never duplicates content, and your notes, progress, highlights, journal and recovery data are never touched.

| Module | What ships |
|---|---|
| Scripture Terminal | Complete **World English Bible** (public domain; 31,098 verses), full-text search, Strong's lexicon (14,197 Hebrew/Aramaic/Greek entries) and ~225k cross-references |
| Theology Academy | All 75 curriculum courses. 21 courses have written lessons (36 lessons with Scripture, context, sources, discussion/review questions, quizzes, flashcards); the other 54 are complete syllabi (objectives, key passages, reading list) |
| Theological Library | 15 public-domain books across five collections, readable and searchable offline, with bookmarks, highlights, notes and progress |
| Prayer Studio | 30 attributed prayers in ten categories, Lectio Divina, Silent prayer |
| Inner Sanctum | Urge-session workflow, 10 recovery lessons, starter plans, trigger journal, help directory |
| Heaven Room | Five environments; ambient sound **on by default** on first entry, with persisted mute/volume/soundscape |
| Observatory | 15 topics with perspectives, debates and references |
| AI Engine | Detects the locally installed model (Ollama, or an existing llama.cpp + Qwen GGUF); no remote APIs |

Optional: encryption at rest (Settings), an embedding model for semantic library search, your own Bibles/courses/books via the import buttons.

### Re-provisioning bundled content (development only; needs internet)

```bash
python3 scripts/build-courses.py          # content/courses/*.txt -> resources/courses/*.json
python3 scripts/fetch-library.py          # public-domain texts -> resources/theological-library/ (+ manifest.json)
python3 scripts/build-lexicon.py ...      # Open Scriptures Strong's data -> resources/lexicon/strongs.json
python3 scripts/build-xrefs.py ...        # OpenBible.info cross-references -> resources/xrefs/openbible.tsv
python3 scripts/build-web-bible.py ...    # eBible.org WEB USFM -> resources/bible/WEB.tsv
```

## Content licences and provenance

- **World English Bible** — public domain (eBible.org; the name is a trademark of eBible.org, so wording must not be altered).
- **Strong's data** — Strong's text is public domain; the Open Scriptures JSON compilation is **CC-BY-SA**, kept as a separate, attributed data file (`resources/lexicon/strongs.json`). Review share-alike obligations before redistributing the app.
- **Cross-references** — OpenBible.info, **CC-BY**, compiled largely from the public-domain Treasury of Scripture Knowledge. Attribution is shown in the reader.
- **Library books** — public-domain texts (manifest records author, translator and the edition's origin). Not in the bundle: in-copyright works, which appear only as a reference list with an import button.
- **Courses and prayers** — original educational text written for this app with AI assistance, labelled as such in every lesson's sources; published works are cited as further reading, never quoted. Published prayers (1662 Book of Common Prayer, Augustine) are public domain.

## Known limits

- Course coverage is staged: 21 courses have full written lessons; 54 are syllabus editions (labelled as such in the course page). The Academy accepts your own course files (docs/COURSE_FORMAT.md).
- The library reader shows text as extracted passages, not page images; PDFs/EPUBs you import are parsed to text.
- Not implemented: morphological parsing/concordance (needs tagged text), tabbed documents, floating panels, multi-pane layouts beyond two-pane split views, light-theme visual polish pass.
- Workspaces save route + sidebar state only (via the command palette).
- On Ubuntu 24.04 the AppImage may need `--no-sandbox` (AppArmor user-namespace restriction); the .deb installs the sandbox helper correctly.
- Embeddings are stored as BLOBs and searched by brute-force cosine in JS (fine for personal libraries), not sqlite-vec.
