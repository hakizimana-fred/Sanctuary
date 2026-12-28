<p align="center"><img src="docs/screenshots/icon.png" width="128" alt="The Sanctuary icon"></p>

# The Sanctuary

Offline desktop theology, Scripture study and spiritual-formation terminal (Electron + Next.js static export + SQLite + local Ollama). See `ARCHITECTURE.md` for design decisions.

## What is it?

A quiet, private desktop app for Bible study and spiritual formation. Everything, including the full Bible, a 75-course theology curriculum, a library of classic books and prayers, is bundled and works with **no internet connection**. Your notes and progress stay on your computer, and an optional local AI model (Ollama or llama.cpp) can help you study without sending anything to a remote service.

| | |
|---|---|
| ![Home](docs/screenshots/home.png) **Home**: today's Scripture, courses to continue, and a gentle practice log | ![Scripture Terminal](docs/screenshots/scripture.png) **Scripture Terminal**: read, search, cross-reference and study the original languages |
| ![Theology Academy](docs/screenshots/academy.png) **Theology Academy**: 75 courses across eight departments, with lessons, quizzes and flashcards | ![Theological Library](docs/screenshots/library.png) **Theological Library**: public-domain classics with bookmarks, highlights and notes |
| ![Prayer Studio](docs/screenshots/prayer.png) **Prayer Studio**: attributed prayers, Lectio Divina and silent prayer | ![Heaven Room](docs/screenshots/heaven-room.png) **Heaven Room**: calm environments with ambient sound for reflection |
| ![Inner Sanctum](docs/screenshots/inner-sanctum.png) **Inner Sanctum**: recovery lessons, urge sessions and a trigger journal | ![Observatory](docs/screenshots/observatory.png) **Spiritual Realm Observatory**: topics with perspectives, debates and references |
| ![AI Engine](docs/screenshots/ai-engine.png) **AI Engine**: detects your local model; no remote APIs | |

## Install

Build the packages with `npm run dist`, then on Debian/Ubuntu:

```bash
sudo dpkg -i release/sanctuary_0.2.2_amd64.deb
```

On Linux the installed app launches automatically when you log in. Turn that off any time from **Sanctuary → Launch at login**.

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
| Observatory | 14 modules: three deep ones (Witchcraft, Wisdom, Wealth; 18 sections with articles, Scripture, sources, AI tutors), 11 overview modules, search and a local knowledge graph |
| Virtual Pulpit | AI Pastor (custom or "Today's Message" sermons written by your local Qwen from verified Scripture), Sunday Service builder, Hymn Studio (32 public-domain hymn texts, 12 collections, 21 with a built-in public-domain organ tune, import your own recordings), sermon archive with AI recall, and an immersive Virtual Church player. Speech is synthesised locally (see below) |
| AI Engine | Detects the locally installed model (Ollama, or an existing llama.cpp + Qwen GGUF); no remote APIs |

Optional: encryption at rest (Settings), an embedding model for semantic library search, your own Bibles/courses/books via the import buttons.

### Virtual Pulpit voices (one-time download, then fully offline)

Sermon speech uses **Piper** neural TTS (five General-American voices: Pastors Michael, Daniel, James, Grace, Elizabeth). The engine and ~375 MB of voice models are not bundled; install them once while online:

```bash
node scripts/provision-tts.mjs          # -> ~/.local/share/sanctuary/tts (override with SANCTUARY_TTS_DIR)
node scripts/provision-tts.mjs --check
scripts/run-e2e-pulpit.sh               # real Qwen + Piper end-to-end check (PULPIT_MIN=6 PULPIT_VOICE=michael)
```

Everything afterwards (writing, speech, hymns, archive) runs without a network. FFmpeg, when installed, stores speech as MP3. **Hymns:** lyrics bundled are public-domain texts only; no recordings are bundled because recordings/arrangements are separately copyrighted. 21 hymns also ship a public-domain tune (MIDI from the [Open Hymnal Project](https://openhymnal.org), see `resources/hymn-midi/`) that the app plays on a built-in organ synthesizer, offline; an imported recording replaces it. Use Hymn Studio → Import audio for your own licensed or public-domain files. Sermons are written section-by-section against a time budget, so a one-hour sermon takes a local model a long time; progress is shown and sections are saved as they finish.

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
