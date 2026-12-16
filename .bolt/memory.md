# Project memory

## Product intent & audience

- Vite + React web app with seasonal/holiday themes (Christmas theme confirmed).
- Animated decorative scenes: Santa walking/jumping/waving, reindeer, snowfall, "Merry Christmas!" message.
- "Gift Catch" mini game: reindeer drop clickable gifts (10 pts each); visitors collect points, save a name, and see a shared top-10 leaderboard.
- Admin controls manage theme and game behavior via Site Settings.

## Brand personality & voice

- Playful, festive, lighthearted tone across holiday overlays and game copy.

## Visual design & UX direction

- Layered animated theme: Santa, reindeer, snowfall, bottom-anchored message.
- Santa layer needs explicit stacking/sizing rules to avoid clipping/zero-height collapse.
- Game UI: tumbling falling gift items (gifts, trees, candy, stars, bells); live score badge top-right with collected-gift trail; clicking badge opens game panel with score + "Top collectors" leaderboard and name-save form.
- Falling animation owns the button's transform, so hover effects target inner elements.
- Theme wrapper blocks clicks; interactive overlays (game) must render outside it or use pointer-events handling/click passthrough.
- After saving a score, further point collection should re-show the save form.
- Asset filenames must be URL-safe; assume assets in `public/` with root-relative paths.

## Decisions, constraints & rationale

- Framework: Vite + React + TypeScript; type check and production build must pass after changes.
- Leaderboard stored in a database table (Supabase), shared across visitors and persistent across reloads; top 10 shown.
- Signed-in users' scores link to their account; visitors can play/save without an account.
- Gift Catch is admin-toggled, database-backed with instant updates like other Christmas settings; theme off hides the game too.
- Earlier fix: invisible Santa resolved via URL-safe image asset copy, keeping animation/layout logic unchanged.
- Auth: keep authentication requirements and references to secure storage; never store credentials in code or memory.

## Open questions & assumptions

- Exact app domain/purpose beyond seasonal themes is unclear.
- Unknown whether multiple seasonal themes exist or only Christmas.
- Assumption: anonymous leaderboard entries need no moderation; unclear if duplicate/abusive names are handled.