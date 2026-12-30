# Project memory

## Product intent & audience

- Vite + React web app with seasonal/holiday themes (Christmas theme confirmed).
- Animated decorative scenes: Santa walking/jumping/waving, reindeer, snowfall, "Merry Christmas!" message.
- "Gift Catch" mini game: reindeer drop clickable gifts (10 pts each); visitors collect points, save a name, and see a shared top-10 leaderboard.
- Admin controls manage theme and game behavior via Site Settings.
- "Verse of the Day" feature: homepage card showing a daily Bible verse with share/download/copy actions.
- Verse favorites: signed-in users can save/unsave the daily verse (heart toggle on card) and view a "My Favorite Verses" panel (book button) with text, reference, occasion (if any), and save date; entries removable, count badge shown. Favorites are per-account and follow the user across devices; signed-out users are prompted to sign in.

## Brand personality & voice

- Playful, festive, lighthearted tone across holiday overlays and game copy.

## Visual design & UX direction

- Layered animated theme: Santa, reindeer, snowfall, bottom-anchored message.
- Santa layer needs explicit stacking/sizing rules to avoid clipping/zero-height collapse.
- Game UI: tumbling falling gift items (gifts, trees, candy, stars, bells); live score badge top-right with collected-gift trail; clicking badge opens game panel with score + "Top collectors" leaderboard and name-save form.
- Falling animation owns the button's transform, so hover effects target inner elements.
- Theme wrapper blocks clicks; interactive overlays (game, favorites panel) must render outside it or use pointer-events handling/click passthrough.
- After saving, the accumulated total should remain visible (not reset to zero); further rounds re-show the save form with the running total.
- Asset filenames must be URL-safe; assume assets in `public/` with root-relative paths.
- Favorites UI: heart button on Verse of the Day card (filled = saved), book button opens favorites panel alongside share actions.

## Decisions, constraints & rationale

- Framework: Vite + React + TypeScript; type check and production build must pass after changes.
- Leaderboard stored in a database table (Supabase), shared across visitors and persistent across reloads; top 10 shown.
- Scoring is cumulative: a saved round is added to the player's existing total via a server-side atomic update (with a safe upper limit), not "keep the highest single attempt". Earlier best-score behavior caused scores to appear to "disappear" when a lower round was saved; fixed.
- One leaderboard entry per player name: names matched case-insensitively with whitespace trimmed; duplicates were merged previously — verified no stranded old attempts remain.
- Signed-in users' scores link to their account; visitors can play/save without an account. Anonymous players' game name is remembered in localStorage on the device; replays update their existing record.
- Gift Catch is admin-toggled, database-backed with instant updates; theme off hides the game too.
- Earlier fix: invisible Santa resolved via URL-safe image asset copy, keeping animation/layout logic unchanged.
- Verse of the Day (completed): data file contains a full-year verse collection (well over 366 unique verses); each calendar day maps to one verse, no repeats within a 365-day cycle. Replaced an older 42-verse picker while keeping display and share/download/copy logic untouched.
- Occasion verses on special days, with occasion name shown on the card (e.g. "· Christmas Day"): fixed-date holidays (New Year, Epiphany, Republic Day India, Valentine's, Women's Day, Labour Day, Independence Day India, Teachers' Day, Gandhi Jayanti, Children's Day, Christmas Eve/Day/Boxing Day, New Year's Eve) plus Easter-cycle dates (Ash Wednesday, Palm Sunday, Maundy Thursday, Good Friday, Easter Sunday, Ascension, Pentecost) computed automatically for every year.
- Verse of the Day is fully automatic (date-driven, no admin step) and responsive.
- Favorites: dedicated database table with row-level security so users can only read/modify their own rows; duplicate saves of the same verse prevented; existing display/share/download logic untouched.
- Auth: full email/password auth exists; keep authentication requirements and references to secure storage; never store credentials in code or memory.

## Open questions & assumptions

- Exact app domain/purpose beyond seasonal themes and Verse of the Day is unclear (appears faith/festival-oriented, India-relevant holidays).
- Unknown whether multiple seasonal themes exist or only Christmas.
- Assumption: anonymous leaderboard entries need no moderation; unclear if duplicate/abusive names are handled.
- localStorage identity is device-only; a new device/browser creates a separate entry unless the normalized name matches.
- Favorites require sign-in by design; unclear whether anonymous/local favorites are wanted later.