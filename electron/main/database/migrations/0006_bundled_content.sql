-- Tracks which bundled content revision is installed so seeding is idempotent and never clobbers a user's own data.
ALTER TABLE course ADD COLUMN bundled_hash TEXT;
ALTER TABLE library_document ADD COLUMN bundled_key TEXT;        -- file name in resources/theological-library for bundled documents
ALTER TABLE library_document ADD COLUMN provenance TEXT;         -- where the digital edition came from
ALTER TABLE library_document ADD COLUMN license TEXT;
ALTER TABLE library_document ADD COLUMN last_opened_at TEXT;
