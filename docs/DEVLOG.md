# Dev log

What was done, session by session. Newest entry at the top.

Format:

## YYYY-MM-DD — short title

- Built: what changed (issue/PR numbers)
- Learned: new concepts
- Problems: what went wrong and how it was fixed (link DEBUG entries)
- Next: the next step

---

## 2026-12-04 — Project health check

- Built: full review of the project, no code changed. Results in
  [reviews/2026-12-04-health-check.md](reviews/2026-12-04-health-check.md): 17 items
  (4 critical, 7 to fix, 6 safety nets). Created `docs/DEVLOG.md` and `docs/DEBUG.md`.
  Fixed two wrong facts in the README (Node version, missing `.env.example`).
- Learned: build and type check pass, but lint (70 errors) catches real crashes the build
  misses, e.g. hooks called after an early `return` in `StickyHeader`.
- Problems: none fixed yet; open items are tracked in the review file.
- Next: fix item 1, the `StickyHeader` rules-of-hooks crash, on a `fix/` branch.
