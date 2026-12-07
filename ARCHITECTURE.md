# THE SANCTUARY — Architecture

Status: Phases 1-10 implemented; see README.md "Known limits". Library embeddings use brute-force cosine over BLOBs (not sqlite-vec).

## 1. Process model

```
┌──────────────── Electron main (Node) ────────────────┐
│ window-manager · app:// protocol · CSP · menus       │
│ ipc/  (zod-validated handlers, one file per domain)  │
│ database/ (better-sqlite3, migrations, FTS5, vec)    │
│ ai-runtime/ (Ollama client, supervisor, RAG)         │
│ filesystem/ (dialogs, import, backup)                │
└───────────────▲──────────────────────────────────────┘
                │ contextBridge: window.sanctuary.* (typed, allow-listed)
┌───────────────┴──────────────────────────────────────┐
│ Preload: exposes ONLY named invoke/subscribe methods │
└───────────────▲──────────────────────────────────────┘
┌───────────────┴──────────────────────────────────────┐
│ Renderer: Next.js static export, served via app://   │
│ contextIsolation on · nodeIntegration off · sandbox  │
└──────────────────────────────────────────────────────┘
```

- Renderer is loaded from a privileged custom `app://` scheme that maps to the static `out/` directory. No dev server in production; in dev, `http://localhost:3000` is allowed only when `!app.isPackaged`.
- Network: all requests other than `app://` and the local AI endpoint (`127.0.0.1:11434`) are blocked via `session.webRequest.onBeforeRequest`. CSP is set via response headers.
- IPC contract lives in `electron/shared/ipc.ts` (channel names + zod schemas), imported by main, preload and renderer so the three cannot drift.

## 2. Decisions that deviate from or interpret the spec

| Spec | Decision | Why |
|---|---|---|
| Prisma ORM | **better-sqlite3 + versioned SQL migrations**, typed repository modules | Prisma's engine binaries are fragile inside Electron/AppImage, and FTS5 virtual tables + sqlite-vec need raw SQL anyway; Prisma would own only a fraction of the schema. Revisit if you want Prisma specifically. |
| Electron Forge or equivalent | **electron-builder** | Produces AppImage + .deb directly. |
| Next.js | Static export (`output: "export"`), hash-free routes | No server after install. |
| Vector search | **sqlite-vec** extension (Phase 2/9) | Lives in the same DB file; CPU-only. |
| Encryption at rest | Journal/recovery fields encrypted with AES-256-GCM, key derived by scrypt from a user passphrase (Phase 5) | Node built-ins only; no native crypto dependency. Optional, as the spec says. |

## 3. Local AI integration (Phase 2)

- Runtime: **Ollama** as the supported local runtime (HTTP on loopback). The app never assumes it is installed: the AI Engine screen detects the binary/daemon, lists models (`/api/tags`), and shows a provisioning guide (offline: import a GGUF via `ollama create` from a local Modelfile) when none exists.
- Supervisor in main: spawn/stop `ollama serve` if the user chose to let the app manage it, health-check, auto-restart with backoff. A crash of the runtime surfaces as a status event, never a main-process crash.
- Profiles (Theology Scholar, Scripture Companion, Spiritual Formation Guide, Recovery Companion, Academic Examiner) are **system-prompt records** over one model. All share a base safeguard prompt: distinguish text / history / interpretation / tradition / speculation; no claims of divine authority, demon identification, or knowledge of God's plans for the user; recovery profile never positions prayer as a substitute for professional treatment.
- Streaming via IPC event channel per request id; abortable.
- RAG: chunk → local embedding model (e.g. `nomic-embed-text` via Ollama) → sqlite-vec + FTS5 hybrid retrieval; answers must carry source ids; UI renders citations only from retrieved chunk ids (never from model-invented references).
- RAM-based recommendation table (e.g. <8 GB → 1.5B/3B Q4; 8–16 GB → 7B Q4; ≥16 GB → 7B–14B Q4).

## 4. Offline content strategy

No theological text is fabricated. Content enters through **import workflows** with a license field recorded per source:

- Bible: importer for OSIS/USFM/JSON/CSV into `bible_verse` + FTS5. Bundled defaults only for public-domain texts (e.g. WEB, KJV) that the user places in `resources/bible/` or imports; original-language lexicons (e.g. openly licensed Strong's/OpenScriptures) likewise via importer with license metadata.
- Courses: a course is a folder of Markdown + frontmatter (`course.yaml`, `lessons/*.md`, `quiz/*.json`). Importer validates and loads into DB. Curriculum structure ships as a manifest and bundled courses (`resources/courses/*.json`, compiled from `content/courses/*.txt`) are seeded idempotently by content hash (`services/seed.ts`); a user's own import is never overwritten.
- Library: EPUB/PDF/TXT/MD import with page-aware chunking.
- Dev-only sample data is flagged `is_sample = 1` and rendered with a visible "sample" badge.

## 5. Database schema (migration 0001 covers the foundation; rest added per phase)

Foundation (P1): `settings`, `workspaces`, `schema_meta`.
P2: `ai_profile`, `ai_conversation`, `ai_message`.
P3: `bible_translation`, `bible_book`, `bible_verse` (+`bible_verse_fts`), `bookmark`, `highlight`, `annotation`, `cross_reference`, `reading_plan`, `reading_history`, `lexicon_entry`.
P4: `department`, `course`, `lesson`, `quiz`, `quiz_question`, `flashcard`, `exam`, `course_progress`, `course_note`.
P5: `recovery_goal`, `trigger_entry`, `urge_session`, `replacement_habit`, `milestone`, `journal_entry` (encrypted columns).
P6: `prayer`, `prayer_list`, `prayer_session`.
P7: `observatory_topic`, `topic_section`.
P9: `library_document`, `library_chunk` (+fts, +vec), `note`, `note_link`, `tag`, `citation`.

Principle: user-authored sensitive tables never store plaintext when encryption is enabled; no table stores a "score" of holiness, purity, or streak-as-sole-metric.

## 6. Component system

`src/components/ui/` primitives (GlassPanel, Button, Kbd, Scripture card, EmptyState, Spinner), `shell/` (Sidebar, Workspace, StatusBar, CommandPalette), feature folders under `src/features/*`. Design tokens are CSS variables (dark default, light alternate) consumed by Tailwind. Fonts are bundled locally (no Google Fonts at runtime).

## 7. Milestones

P1 foundation → P2 AI → P3 Scripture → P4 Academy → P5 Inner Sanctum → P6 Prayer → P7 Observatory → P8 Heaven Room → P9 Library/Notebook → P10 packaging & offline validation. Each phase ends with: builds, launches, feature works with real data paths, empty/error/loading states present.
