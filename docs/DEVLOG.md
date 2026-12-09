# Dev log

What was done, session by session. Newest entry at the top.

Format:

## YYYY-MM-DD — short title

- Built: what changed (issue/PR numbers)
- Learned: new concepts
- Problems: what went wrong and how it was fixed (link DEBUG entries)
- Next: the next step

---

## 2026-12-10 — Security audit clean; challenge clouds tidied (health check #27)

- Built: `pnpm audit`: 0 known vulnerabilities. Challenge clouds build their material and shape
  once (`useMemo`) and free them on unmount (`ChallengeBurgerScene.tsx`). No visible change.
- Learned: measure before fixing. Counting GPU buffers on the live page showed the "leak" never
  grew (the clouds don't re-render), so this was tidy-up, not a speed fix.
- Problems: two screenshots of the same build differ (the clouds bob with real frame timing), so
  before/after was compared by eye.

## 2026-12-09 — Unit tests with Vitest

- Built: Vitest 5 (`pnpm test:unit`, `vitest.config.ts`: only `lib/**/*.test.ts`), runs in CI
  after the type check. Logic tests moved out of Playwright: `lib/menuHours.test.ts`,
  `lib/cartAvailability.test.ts`; new `lib/money.test.ts`, `lib/modelPaths.test.ts` (14 tests,
  under a second). `@types/node` 20 → 22 to match Node 22 (Vitest needs it).
- Learned: unit tests need no build, server or browser: logic gets checked in milliseconds.
  Also `resolveModelPath` (menu cards' database paths, from #40).

## 2026-12-09 — Checkout blocks sold-out and closed items (health check #39)

- Built: checkout asks the database again (on open and on Place Order, 8 s limit) whether the
  bag's menu items are sold out or closed; blocked items show the reason + Remove, Place Order
  stays disabled. Files: `lib/cartAvailability.ts`, `CheckoutPage`, test
  `e2e/checkout-availability.spec.ts`; `e2e/helpers.ts` answers the new request by default.
- Learned: supabase-js retries failed reads after a pause (setTimeout). With Playwright's paused
  clock that pause never ends, so an unrecorded request hangs instead of failing.
- Next: Vitest for the plain logic (`lib/menuHours.ts`, `lib/cartAvailability.ts`).

## 2026-12-09 — Breakfast hours: greyed out instead of hidden

- Built: the menu's `FORCE_SHOW_ALL_TIMES` demo switch is gone. Breakfast (07:00–11:00, from the
  database) stays on the menu; outside its hours the card is greyed out with "Available
  07:00–11:00" and disabled buttons. Visitor's local clock, read once when the menu loads.
  Sold-out buttons are now really disabled too (before, only the mouse was blocked).
  Files: `lib/menuHours.ts`, `MenuPage`, `MenuCard`, `SmallCard`, test `e2e/menu-hours.spec.ts`.
- Learned: a function that takes the time as an argument (`isOpenAt(item, now)`) is easy to test.
- Next: menu screenshots in CI change (tests run at 13:00, so breakfast is closed there): re-make.

## 2026-12-09 — Lint in CI

- Built: CI runs `pnpm lint` after the type check; an error fails the pull request (warnings
  don't, 31 left). Files: `.github/workflows/ci.yml`, README.
- Learned: lint at 0 only stays at 0 if CI checks it on every change.

## 2026-12-09 — Debug leftovers removed (health check #28)

- Built: removed `console.log("LOGIN SUCCESS")` (AdminLogin) and the Ctrl+Shift+K shortcut's
  console message (DevShortcut). The shortcut itself stays: tests and the README screenshot
  script use it on the production build.
- Next: the menu's `FORCE_SHOW_ALL_TIMES` switch becomes greyed-out breakfast cards outside
  07:00–11:00 (`feat/breakfast-hours`).

## 2026-12-09 — CI on Linux, lint at 0, Vercel storage

- Built: CI moved from macOS to Linux (#38): macOS runners failed to start 4 times. The 12
  approved screenshots were re-made on Linux and compared with the Mac ones by eye first;
  screenshot tests now run in CI only, and a "Run workflow" button makes new ones.
  #37 merged (lint 65 → 33). React hook rules fixed (33 → 0): shared `lib/useIsClient` and
  `lib/useSecretMenuActive` (useSyncExternalStore) replace copied effects; the loading screen,
  admin drawer and whisper popup adjust state while drawing; 3D scenes read the camera via
  `get()`. The secret-menu banner now shows as soon as the code is entered (owner's choice).
  Sticky header test now waits until the header matches (failed 1 in 24 under load).
- Learned: lint can't tell an on-click function from drawing code: those few lines are marked
  with a reason instead of hidden. Vercel Hobby has 10 GB deployment storage for the whole
  account; every push makes a deployment (~34 MB of `public/` each).
- Problems: Vercel storage hit 100% (115 deployments). Retention policy set short on smashd and
  thecontaineronline. Merges wait until usage is back under 10 GB.
- Next: merge the hook-rules PR; leave unused original models out of Vercel uploads
  (`.vercelignore`); lint in CI; Vitest.

## 2026-12-08 — Faster first load: low-poly 3D models

- Built: simplified copies of burger.glb, onion_rings_extra.glb and nuggets_extra.glb in
  `public/3d-models-lowpoly/`, originals untouched; `lib/modelPaths.ts` picks the folder (ADR 0002).
  3D per page 15.7 MB → 4.3 MB, 14.2 s → 4.6 s on simulated 4G. Also merged #34 (README
  screenshots) and #35 (checkout card form).
- Learned: model weight is points (vertices), not only file compression; meshoptimizer simplifies
  per part; a "before" in a speed test must go over the same throttled network as the "after".
- Problems: screenshot tests hide the 3D, so a separate before/after script was needed;
  GitHub macOS runners failed twice from capacity (reran).
- Also: lint 65 → 33 errors (third-party `public/draco` skipped, quotes escaped in text, `any`
  casts removed); the 33 left are React hook rules, next PR. Sticky header e2e test is flaky
  under heavy local load (passes alone 24/24).
- Next: Vitest for unit tests; React hook lint errors to 0; lint in CI.

## 2026-12-08 — Six PRs merged, live account page, sticky header

- Built: merged #24 (admin categories, #18), #25 (3D fallback, #2/#29), #26 (loading limit, #3),
  #27 (guest tracker, #38; SQL run in Supabase first), #28 (card brand label 5px lower),
  #29 (account page: live order status, error message, 8 s limit, footer stays down).
  #30 open: sticky header only after the main header is off screen, duplicate removed, 404 page.
  Branch protection on main (CI must pass, branch up to date) and auto-merge turned on.
- Learned: IntersectionObserver tells when an element is on screen. Supabase Realtime and its
  channel names. Auto-merge only waits if checks are required. Preview links need a Vercel login.
- Problems: #26 merged before CI (no branch protection); see DEBUG. The live tracker and account
  tests were done by hand on the live site; the preview couldn't be opened without Vercel login.
- Also: #30 merged (sticky header). It showed that the main header looked different per page
  (menu: no frame, account: blue): #32 gives every page the same frame and removes a 39px gap above
  the kitchen banner. Lesson: a visual change goes live only after I've seen it (new rule in the
  global CLAUDE.md). Health check: 23 of 38 done, nothing visitor-facing left.
- Next: the old lint errors (then lint in CI); Vitest; a shared
  "listen to orders" hook for the tracker and account page; clean `pnpm install` (old npm leftovers
  in node_modules).

---

## 2026-12-06 — Checkout errors, guest orders, admin-only access

- Built: #19 failed orders stay on checkout with a message, button locks while saving;
  #36 guest orders were refused by the database since 2026-07-25, now saved again (PR #20).
  #37 only the admin can open `/admin` and change orders, menu, settings, challenge (PR #21).
  #35 closed: not reproduced by hand (PR #19).
- Learned: row-level security (RLS): database rules for who may read or change each row.
  `insert().select()` also needs a read rule. Logged in is not the same as admin.
- Problems: the #19 fix showed a hidden bug (#36) as soon as errors were visible.
- Next: #38 guest order tracker; #2/#29, #3, #18 need decisions; old lint errors; Vitest.

---

## 2026-12-05 — Six bug fixes merged

- Built: fixed and merged #1 header crash (PR #11), #34 bag closes at checkout (#12),
  #33 secret menu link shows right away (#13), #21 footer Contact link (#14),
  #9 preload the real burger model (#15), #32 round prices to cents (#16).
  Each has a regression test in `e2e/regressions/`. DEBUG entries + new item #35 (#17).
- Learned: decimals in binary can't be exact (0.1 never ends), so money math gives
  $8.091000000000001. Round to cents, or later store money as whole cents.
  A fix branch is updated with a merge from main, then CI runs before each merge.
- Problems: lint still has old `set-state-in-effect` errors in `Nav.tsx` and
  `MobileMenu.tsx` (not caused by #33, left for a separate fix).
- Next: check #35 (menu page footer links) on the live site; decide #2, #29, #3, #19, #18;
  fix the old lint errors; add Vitest for unit tests.

---

## 2026-12-05 — CI on every pull request

- Built: `.github/workflows/ci.yml` (macOS runner): install with frozen lockfile, type check,
  build, all Playwright tests; report uploaded on failure. On CI Playwright only starts the
  already built site. Supabase URL + anon key are repo secrets (added by hand). Review #12 ✅.
- Learned: the approved Mac screenshots also pass on GitHub's Mac. A slower machine finds
  timing bugs a fast laptop hides.
- Problems: the first run found a real bug: `/secret-menu` without access can leave the
  loading screen stuck forever (added to #3). That test is `test.fixme` until #3 is fixed.
  Also #34 (cart drawer stays open after Proceed to Checkout) was found on the PR #7 preview.
- Next: fixes in order, starting with #1 (header crash).

---

## 2026-12-05 — Click-through tests: cart, checkout, secret menu

- Built: `e2e/flows.spec.ts` (desktop), 4 tests:
  - cart: add, +, refresh, Clear Cart
  - checkout: pickup + promo + card → confirmation; the `orders` save and the promo check are
    answered inside the test (`page.route`), and the test checks exactly one order with the right content
  - secret menu: no access → `/menu`; Ctrl+Shift+K, wrong code, right code, secret page, nav link
  - Stable: 3 runs in a row, 12/12. Screenshot tests still 12/12. FEATURES.md Auto lines updated.
- Learned:
  - There are two bag buttons (header + sticky header above the screen); Playwright counts
    both as visible, so the test picks the one inside `main`.
  - The page clock can only be paused once per test (time can't go back), so it's paused in `beforeEach`.
  - Using the dev shortcut in a test protects it: if a later fix breaks it, the test fails.
- Problems (real site issues found by the tests):
  - #32: order amounts are saved unrounded (8.091000000000001 for "$8.09").
  - #33: the nav secret link only appears after changing page.
  The tests accept today's behaviour and have notes on how to tighten them after the fixes.
- Next: CI (GitHub runs the tests on every PR), then the fixes, starting with #1.

---

## 2026-12-05 — Sauces: Garlic Mayo and Hot Honey, all $0.50

- Built:
  - Database (run by hand in the Supabase SQL Editor, one transaction): House Sauce row
    renamed to Garlic Mayo (`garlic_mayo.glb`), new Hot Honey row (`hot_honey.glb`, spicy),
    every sauce in the menu's Sauces section now $0.50. Checked on the live site.
  - Test recording (`pnpm e2e:record`) and menu screenshots updated; the difference
    picture showed only the Sauces section changed. Review #30 ✅, #31 ✅ (couldn't reproduce).
- Learned: the Supabase SQL Editor runs only the highlighted text if something is selected,
  which gave a confusing "syntax error … LINE 1" on the first try.
  The builder's "Extra sauce" (+$0.50, in code) is separate from the menu's sauce items (database).
- Problems: none in the code.
- Next: click-through tests, CI.

---

## 2026-12-05 — PR #4 merged, menu findings

- Built: PR #4 merged (screenshot tests). Health check items #30 (House Sauce has no model)
  and #31 (fries tilt on the extras card, on hold) added; FEATURES.md 3.4 links them.
- Learned: a preview with fake data in the test browser (`page.route`) shows a change
  without touching the database or the code. 3D is masked in the screenshot tests,
  so 3D looks still need a human check on the preview.
- Problems: the first extras preview was taken before the models loaded (empty boxes):
  wait for the `.glb` responses, then let them draw.
- Next: House Sauce swap (price, then database), click-through tests, CI.

---

## 2026-12-05 — Playwright safety net: screenshot tests

- Built (branch `test/playwright-baseline`):
  - Playwright on the production build, desktop (1280×800) and phone (iPhone 13 size):
    `playwright.config.ts`, scripts `test:e2e` and `e2e:record`.
  - Fake backend: Supabase reads replayed from `e2e/fixtures/supabase.har`
    (recorded by `e2e/tools/record-supabase.ts`, keys removed, codes swapped);
    Realtime switched off. Tests never touch the real database.
  - 12 screenshot tests (`e2e/visual.spec.ts`): home, menu, `/menu/202`, build, challenge,
    empty checkout. Shared setup in `e2e/helpers.ts`, `e2e/screenshot.css`.
  - Stable: 3 full runs in a row, 36/36 passed. Review item #13 🟨, FEATURES.md Auto lines updated.
- Learned:
  - The test browser draws 3D on the CPU. Letting time run freely made pages fall minutes behind.
    Fix: pause the page clock and jump it forward (`clock.fastForward`) in ≤0.4 s steps
    (GSAP treats bigger gaps as a freeze).
  - Full-page screenshots stretch the window, which breaks 100vh layouts (`/build`): use a
    normal screenshot there.
  - "Loaded" needs three checks: loading screen gone, no `.glb` still downloading, and a known
    text visible. Error answers (the missing `burger1.glb`, item #9) count as done.
  - Random things must be hidden or covered: 3D canvases (masked), background shapes and the
    logo glitch (CSS only during screenshots). Always look at the pictures, not only the ticks.
- Problems:
  - A whole page stayed blank while one model loaded: R3F's `<Canvas>` suspends everything
    above it. Real site issue, added as review item #29.
  - Flaky runs: Lineup cards caught mid-fade (homepage now waits 4 s), and the logo glitch
    flashing at random (hidden in screenshots).
  - Running 3 full checks took 9 minutes with no output: each run rebuilt the site.
    Build once and run against it, and show progress.
- Next: commit, PR, then click-through tests (cart, checkout with mocked insert, secret menu).

---

## 2026-12-04 — Unsaved work cleaned up, pnpm only

- Built:
  - PR #1 merged: health check + feature map docs.
  - PR #2 merged: contact section spacing now applies up to 835px (portrait tablets).
    Checked on the Vercel preview. Review item #11 ✅.
  - Deleted `package-lock.json`, added `"packageManager": "pnpm@11.5.0"` to `package.json`.
    [ADR 0001](decisions/0001-pnpm-only.md). Review item #7 ✅.
- Learned: a `webglcontextlost` handler with `preventDefault()` was in the unsaved work, but
  three.js `WebGLRenderer` already does that internally (`WebGLRenderer.js`), so it was
  dead code and was dropped. Check what the library already does before adding a fix.
  `--frozen-lockfile` proves the lockfile matches `package.json`.
- Problems: none.
- Next: Playwright baseline (screenshots + main flows).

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
