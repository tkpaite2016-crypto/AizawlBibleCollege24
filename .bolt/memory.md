# Project memory

## Product intent & audience

- Vite + React web app with seasonal/holiday themes (Christmas theme confirmed).
- Animated decorative scenes: Santa walking/jumping/waving, reindeer, snowfall, "Merry Christmas!" message.
- "Gift Catch" mini game: reindeer drop clickable gifts (10 pts each); visitors collect points, save a name, and see a shared top-10 leaderboard.
- Admin controls manage theme and game behavior via Site Settings.
- "Verse of the Day" feature: homepage card showing a daily Bible verse with share/download/copy actions.
- Verse images are branded for "Aizawl Bible College" (logo + branding on generated image).
- Verse favorites: signed-in users save/unsave the daily verse (heart toggle) and open a "My Favorite Verses" panel via the bookmark button. Favorites are per-account, follow the user across devices; signed-out users are prompted to sign in.
- Additional app surfaces exist: certificate preview, email confirmation, error examples, push notifications (inferred from codebase).

## Brand personality & voice

- Playful, festive, lighthearted tone across holiday overlays, game, and favorites copy.
- Verse imagery is elegant/devotional: gold decorative borders, styled reference badge, readable large verse text.

## Visual design & UX direction

- Layered animated theme: Santa, reindeer, snowfall, bottom-anchored message.
- Santa layer needs explicit stacking/sizing rules to avoid clipping/zero-height collapse.
- Game UI: tumbling falling gift items; live score badge top-right with collected-gift trail; clicking badge opens game panel with score + leaderboard and name-save form.
- Falling animation owns the button's transform, so hover effects target inner elements.
- Theme wrapper blocks clicks; interactive overlays must render outside it or handle pointer-events/click passthrough.
- After saving a score, the accumulated total stays visible; further rounds re-show the save form with the running total.
- Asset filenames must be URL-safe; assets in `public/` with root-relative paths.
- Verse of the Day image design (per user-provided reference): gold decorative borders and footer, large readable verse text, styled reference badge, date/occasion label, Aizawl Bible College logo/branding.
- Verse image background: user-supplied scenic images chosen randomly per render; only the background rotates — text layout and actions stay fixed.
- Favorites panel is a true responsive modal: centered overlay with dimmed/blurred backdrop; full-width with margins on phones, comfortable card on desktop; list scrolls inside the modal, page scroll locked behind; closes via X, backdrop click, or Escape.
- Each saved verse in the modal has share (native share sheet, falls back to copy) and copy actions (verse + reference + site link, with checkmark confirmation); heart removes the favorite.
- Heart button on Verse of the Day card (filled = saved), bookmark/book button opens favorites modal.

## Decisions, constraints & rationale

- Framework: Vite + React + TypeScript; type check, lint, and production build must all pass after changes.
- Leaderboard stored in Supabase, shared and persistent; top 10 shown.
- Scoring is cumulative: saved rounds add to the player's total via a server-side atomic update (with a safe upper limit), not "keep the highest attempt".
- One leaderboard entry per player name: case-insensitive match, whitespace trimmed; no stranded old attempts.
- Signed-in users' scores link to their account; visitors can play/save without an account. Anonymous game name remembered in localStorage on the device; replays update the existing record.
- Gift Catch is admin-toggled, database-backed with instant updates; theme off hides the game.
- Verse of the Day: full-year data file (well over 366 unique verses), one verse per calendar day, no repeats in a 365-day cycle.
- Occasion verses on special days with occasion name shown: fixed-date holidays (India-relevant + Christian calendar) plus Easter-cycle dates computed automatically for every year.
- Verse image backgrounds: multiple user-provided scenic images in `public/`, selected randomly at generation; text/actions unchanged by background switch.
- Favorites: dedicated Supabase table with row-level security (users read/modify only their own rows); duplicate saves prevented.
- Auth: full email/password auth exists; keep authentication requirements and references to secure storage; never store credentials in code or memory.
- Codebase hygiene: unused/dead files are removed; lint suppressions only per-line with justification rather than restructuring working code (e.g., fast-refresh disables on context/hook export files).
- Bundle optimization: heavyweight libraries (React, PDF generator, push notifications) split into separate vendor chunks for better caching; app source lives in its own chunk.
- Intentional run-once hook behavior is documented in code rather than "fixed" with dependency changes.
- "Failed to fetch" errors against Supabase in the sandbox preview are network restrictions of the environment, not code bugs; verified fine in a real browser.

## Open questions & assumptions

- Exact app domain/purpose beyond seasonal themes and Verse of the Day is unclear (faith/festival-oriented, India-relevant holidays; also has certificates and email confirmation flows).
- Unknown whether multiple seasonal themes exist or only Christmas.
- Assumption: anonymous leaderboard entries need no moderation; duplicate/abusive name handling unclear.
- localStorage identity is device-only; a new device creates a separate entry unless the normalized name matches.
- Favorites require sign-in by design; unclear whether anonymous/local favorites are wanted later.
- Share fallback on desktop browsers without Web Share API relies on copy — user acceptance untested.
- Random background selection: whether randomness should be per-download, per-day, or user-selectable is unresolved.
- Unclear if more scenic backgrounds will be added later; design keeps background list easily extendable.