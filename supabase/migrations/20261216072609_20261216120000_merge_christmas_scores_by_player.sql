/*
# Make Christmas Gift Catch scores unique per player name

1. Purpose
- Treats names as one canonical player identity for the public holiday game.
- Merges existing duplicate names so the leaderboard shows one row per player.
- Replaces direct browser inserts with one atomic database function that updates a
  player's existing best score instead of creating another row.

2. Modified Table: `christmas_game_scores`
- Adds `player_key`, a generated lowercase-and-trimmed version of `player_name`.
- Adds a unique index on `player_key`, so names cannot be duplicated by case or spaces.
- Existing duplicate rows are merged into the oldest highest-scoring row for each name.
- The merged row keeps the highest score recorded for that player.

3. Security
- Direct INSERT access is revoked from anon and authenticated clients.
- The public `submit_christmas_game_score(text, integer)` function is the only write
  path for the game. It validates the name and score, derives the signed-in user from
  auth.uid(), and atomically inserts or updates the normalized player row.
- The function uses a fixed search path and is intentionally callable by anon and
  authenticated because visitors may play without signing in.
- Existing public SELECT access remains unchanged so visitors can view the leaderboard.

4. Important Notes
- Anonymous players are identified in the browser by the saved display name, while the
  database enforces uniqueness for everyone.
- A repeat play updates the player's stored best score; a lower later score does not
  replace a higher score.
- This migration is safe to re-run. Existing duplicate cleanup becomes a no-op after
  the unique index is present, and the function is replaced idempotently.
*/

ALTER TABLE christmas_game_scores
ADD COLUMN IF NOT EXISTS player_key text
GENERATED ALWAYS AS (lower(trim(player_name))) STORED;

WITH ranked AS (
  SELECT
    id,
    score,
    row_number() OVER (
      PARTITION BY player_key
      ORDER BY score DESC, created_at ASC, id ASC
    ) AS row_number,
    max(score) OVER (PARTITION BY player_key) AS best_score
  FROM christmas_game_scores
)
UPDATE christmas_game_scores AS scores
SET score = ranked.best_score
FROM ranked
WHERE scores.id = ranked.id
  AND ranked.row_number = 1
  AND scores.score <> ranked.best_score;

WITH ranked AS (
  SELECT
    id,
    row_number() OVER (
      PARTITION BY player_key
      ORDER BY score DESC, created_at ASC, id ASC
    ) AS row_number
  FROM christmas_game_scores
)
DELETE FROM christmas_game_scores AS scores
USING ranked
WHERE scores.id = ranked.id
  AND ranked.row_number > 1;

CREATE UNIQUE INDEX IF NOT EXISTS christmas_game_scores_player_key_uidx
ON christmas_game_scores (player_key);

REVOKE INSERT ON christmas_game_scores FROM anon, authenticated;

CREATE OR REPLACE FUNCTION submit_christmas_game_score(
  p_player_name text,
  p_score integer
)
RETURNS TABLE (
  id uuid,
  player_name text,
  score integer,
  created_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  normalized_name text;
BEGIN
  normalized_name := trim(p_player_name);

  IF char_length(normalized_name) NOT BETWEEN 1 AND 24 THEN
    RAISE EXCEPTION 'Invalid player name';
  END IF;

  IF p_score IS NULL OR p_score < 1 OR p_score > 100000 THEN
    RAISE EXCEPTION 'Invalid game score';
  END IF;

  RETURN QUERY
  INSERT INTO christmas_game_scores (player_name, score, user_id)
  VALUES (normalized_name, p_score, auth.uid())
  ON CONFLICT (player_key) DO UPDATE
  SET
    player_name = EXCLUDED.player_name,
    score = GREATEST(christmas_game_scores.score, EXCLUDED.score),
    user_id = COALESCE(christmas_game_scores.user_id, EXCLUDED.user_id)
  RETURNING
    christmas_game_scores.id,
    christmas_game_scores.player_name,
    christmas_game_scores.score,
    christmas_game_scores.created_at;
END;
$$;

REVOKE EXECUTE ON FUNCTION submit_christmas_game_score(text, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION submit_christmas_game_score(text, integer) TO anon, authenticated;
