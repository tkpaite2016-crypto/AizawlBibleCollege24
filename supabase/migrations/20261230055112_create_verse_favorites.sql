/*
# Create verse_favorites table

1. New Tables
- `verse_favorites` — one saved verse per user per Bible reference
  - `id` (uuid, primary key, auto-generated)
  - `user_id` (uuid, NOT NULL, references auth.users, deleted when the account is deleted)
  - `reference` (text, NOT NULL) — e.g. "Jeremiah 29:11"
  - `verse_text` (text, NOT NULL) — the verse text saved at the time of favoriting
  - `occasion` (text, nullable) — occasion name if the verse was a special-day verse
  - `created_at` (timestamptz, defaults to now)
  - Unique constraint on (user_id, reference) so saving the same verse twice is a no-op.
2. Security
- Enable RLS.
- Grant SELECT/INSERT/DELETE to authenticated only.
- Owner-scoped policies: users can only see/insert/delete their own favorites.
*/

CREATE TABLE IF NOT EXISTS verse_favorites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  reference text NOT NULL,
  verse_text text NOT NULL,
  occasion text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, reference)
);

ALTER TABLE verse_favorites ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, DELETE ON verse_favorites TO authenticated;

DROP POLICY IF EXISTS "select_own_verse_favorites" ON verse_favorites;
CREATE POLICY "select_own_verse_favorites"
ON verse_favorites FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_verse_favorites" ON verse_favorites;
CREATE POLICY "insert_own_verse_favorites"
ON verse_favorites FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_verse_favorites" ON verse_favorites;
CREATE POLICY "delete_own_verse_favorites"
ON verse_favorites FOR DELETE
TO authenticated
USING (auth.uid() = user_id);
