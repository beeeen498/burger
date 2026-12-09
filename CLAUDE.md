@AGENTS.md

## Project rules

- Package manager: **pnpm only** (`pnpm install`, `pnpm add`). Never `npm install`. See docs/decisions/0001-pnpm-only.md
- Feature map and manual checks: docs/FEATURES.md
- Open issues: docs/reviews/2026-12-04-health-check.md
- Tests: `pnpm test:unit` (Vitest, plain logic in `lib/*.test.ts`) and `pnpm test:e2e` (Playwright, see README "Testing"). Screenshot tests run only in CI (Linux); changed on purpose: "Run workflow" with "Make new screenshots" (README "Testing"), then look at the images
