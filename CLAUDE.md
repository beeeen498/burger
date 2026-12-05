@AGENTS.md

## Project rules

- Package manager: **pnpm only** (`pnpm install`, `pnpm add`). Never `npm install`. See docs/decisions/0001-pnpm-only.md
- Feature map and manual checks: docs/FEATURES.md
- Open issues: docs/reviews/2026-12-04-health-check.md
- Tests: `pnpm test:e2e` (Playwright, see README "Testing"). Screenshots changed on purpose: `--update-snapshots`, then look at the images
