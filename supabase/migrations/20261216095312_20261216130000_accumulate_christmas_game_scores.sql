/*
# Accumulate repeat Christmas Gift Catch scores

1. Purpose
- Fixes repeat plays so a returning player’s new round is added to their existing
  leaderboard total instead of being ignored when it is lower than the old score.
- Keeps one leaderboard row per normalized player name.

2. Modified Function
- Replaces `submit_christmas_game_score(text, integer)`.
- Validates the submitted round score server-side.
- Atomically adds the new round score to the existing player total.
- Caps the stored total at 100,000 points to keep the value bounded.
- Returns the updated leaderboard row to the browser.

3. Security
- The function remains a public, server-enforced write path because anonymous visitors
  are allowed to play.
- The caller identity for signed-in users continues to come from `auth.uid()` rather
  than a browser-supplied user id.
- The fixed `public` search path and existing restricted table grants remain in place.

4. Notes
- Existing scores are preserved. Future successful saves add the current round to that
  player’s existing total.
- This migration is safe to re-run because it uses CREATE OR REPLACE FUNCTION.
*/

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
    score = LEAST(100000, christmas_game_scores.score + EXCLUDED.score),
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
