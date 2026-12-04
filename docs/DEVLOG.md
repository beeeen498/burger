# Dev log

What was done, session by session. Newest entry at the top.

Format:

## YYYY-MM-DD — short title

- Built: what changed (issue/PR numbers)
- Learned: new concepts
- Problems: what went wrong and how it was fixed (link DEBUG entries)
- Next: the next step

---

## 2026-12-04 — Feature map for checking and testing

- Built: `docs/FEATURES.md`, a map of every feature (12 areas): what it does, files, data,
  manual check boxes, auto-test status, known issues. Plus reference tables for routes,
  Supabase tables, browser storage keys, 3D canvases and timings. No code changed.
- Learned: reading every component found 11 more problems the tools missed (items 18–28 in the
  health check), e.g. admin "Add Item" uses categories the menu doesn't show.
- Problems: none fixed yet. Health check now has 28 items.
- Next: Playwright baseline (screenshots + main flows) before any fix, so fixes can't silently
  change how the site looks or works.

## 2026-12-04 — Project health check

- Built: full review of the project, no code changed. Results in
  [reviews/2026-12-04-health-check.md](reviews/2026-12-04-health-check.md): 17 items
  (4 critical, 7 to fix, 6 safety nets). Created `docs/DEVLOG.md` and `docs/DEBUG.md`.
  Fixed two wrong facts in the README (Node version, missing `.env.example`).
- Learned: build and type check pass, but lint (70 errors) catches real crashes the build
  misses, e.g. hooks called after an early `return` in `StickyHeader`.
- Problems: none fixed yet; open items are tracked in the review file.
- Next: fix item 1, the `StickyHeader` rules-of-hooks crash, on a `fix/` branch.
