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

## First-time setup (needs internet once, then fully offline)

1. **Local AI** – install [Ollama](https://ollama.com), then `node scripts/provision-model.mjs pull qwen2.5:7b` (pick by RAM; the AI Engine screen recommends one). Fully offline: `node scripts/provision-model.mjs gguf /path/model.gguf`. Optional: `ollama pull nomic-embed-text` and choose it as the embedding model for semantic library search.
2. **Bible** – Scripture Terminal → *Import translation* (`.json` or `.tsv`, licence required). A tiny dev-only KJV excerpt: `resources/bible/SAMPLE-kjv-excerpt.tsv`.
3. **Courses** – Theology Academy → *Import course content* (`docs/COURSE_FORMAT.md`; dev sample in `resources/courses/`).
4. **Lexicon / cross-references / library books** – import from their respective screens.
5. **Settings → encryption** (optional): passphrase-encrypts journal, prayers and recovery data (AES-256-GCM, scrypt). A lost passphrase cannot be recovered.

## What is and isn't included

Built-in: curriculum *structure* (8 departments, 85 courses), 15 Observatory topics and 15 dictionary entries (editorial summaries, no quotations), AI profiles with safeguard prompts, ambient audio synthesised with WebAudio (no audio files).
**Not bundled** (import required, never fabricated): Bible text, lexicons, cross-references, lesson content, books.

## Known limits

- AI features were tested only for their failure paths here (no Ollama on the dev machine); streaming against a real model is untested.
- Not implemented: morphological parsing/concordance (needs tagged text), tabbed documents, floating panels, multi-pane layouts beyond two-pane split views, light-theme visual polish pass.
- Workspaces save route + sidebar state only (via the command palette).
- On Ubuntu 24.04 the AppImage may need `--no-sandbox` (AppArmor user-namespace restriction); the .deb installs the sandbox helper correctly.
- Embeddings are stored as BLOBs and searched by brute-force cosine in JS (fine for personal libraries), not sqlite-vec.
