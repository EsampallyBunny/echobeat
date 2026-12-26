-- =========================================================
-- Bulk import support
--   - audio is attached by the admin AFTER metadata import,
--     so audio_path can no longer be NOT NULL.
--   - a song can never be published without audio (DB-level guard).
--   - source_url lets the importer detect "already imported" by
--     the original link, in addition to title+artist matching.
--   - case-insensitive (artist_id, title) index powers fast
--     duplicate lookups during import.
-- =========================================================

ALTER TABLE public.songs
  ALTER COLUMN audio_path DROP NOT NULL;

ALTER TABLE public.songs
  ADD COLUMN IF NOT EXISTS source_url TEXT;

-- A song can only be published once it actually has playable audio.
ALTER TABLE public.songs
  ADD CONSTRAINT songs_published_requires_audio
  CHECK (published = false OR audio_path IS NOT NULL);

CREATE INDEX IF NOT EXISTS songs_source_url_idx
  ON public.songs (source_url)
  WHERE source_url IS NOT NULL;

CREATE INDEX IF NOT EXISTS songs_artist_title_lower_idx
  ON public.songs (artist_id, lower(title));

-- Note: artists already has a unique case-insensitive index on name
-- (artists_name_lower_idx, from the initial schema migration) — reused
-- as-is by findOrCreateArtist(), no change needed here.
