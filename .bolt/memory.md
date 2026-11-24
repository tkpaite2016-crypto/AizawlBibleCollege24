# Project memory

## Product intent & audience

- Vite + React web app with seasonal/holiday themes (Christmas theme confirmed).
- Includes animated decorative scenes: Santa walking, jumping, waving; reindeer; snowfall; "Merry Christmas!" message.
- Has admin controls for managing theme/decorative behavior.

## Brand personality & voice

- Playful, festive, lighthearted tone for holiday overlays.

## Visual design & UX direction

- Christmas theme uses layered animated elements: Santa image, reindeer, snowfall, message anchored at bottom.
- Santa layer needs explicit visible stacking/sizing rules to avoid clipping or zero-height collapse.
- Asset filenames must be URL-safe to ensure reliable browser loading.
- Layout preserves existing reindeer, snowfall, and admin controls when fixing individual theme elements.

## Decisions, constraints & rationale

- Framework: Vite + React; TypeScript in use (type checks run).
- Fixed invisible Santa by adding a reliable, URL-safe copy of the image asset and updating the theme reference rather than changing layout/animation logic.
- Kept existing animation, layout, reindeer, snowfall, and admin controls unchanged during the fix.
- Build and type checks must pass after changes.

## Open questions & assumptions

- Exact app domain/purpose beyond seasonal themes is unclear.
- Assumption: assets live in `public/` and are referenced via root-relative paths.
- Unknown: whether multiple seasonal themes exist or only Christmas.