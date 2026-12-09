# Debug log

Solved bugs and what they taught me. Newest entry at the top.
Open bugs are listed in [reviews/2026-12-04-health-check.md](reviews/2026-12-04-health-check.md)
(and as GitHub issues with the bug label).

Format:

## YYYY-MM-DD — short title

- Symptom: what I saw
- Error: the key line of the message
- Cause: the real reason
- Fix: what solved it (commit or PR link)
- Lesson: how to avoid or spot it next time

---
## 2026-12-09 — Checkout tests hung after adding the availability check

- Symptom: two old checkout tests (#19) failed: the order was never sent. Only in tests; the
  real site worked.
- Error: `expect(received).toBe(expected)` → Expected: 1, Received: 0 (no order request).
- Cause: the new availability request wasn't in the recorded test data, so it failed. supabase-js
  then **retries after a pause** (a `setTimeout`), and these tests stop the page's clock
  (`page.clock.pauseAt`): the pause never ended, so Place Order waited forever.
- Fix: the test setup answers that request by default ("every item available"),
  `e2e/helpers.ts`; tests about it give their own answer. PR #44.
- Lesson: with a paused clock, anything that waits on a timer (retries, debounce, time limits)
  hangs instead of failing. A request the recording doesn't know needs its own answer.

## 2026-12-09 — Menu page downloaded onion rings and nuggets twice

- Symptom: after the low-poly change (#36), the live menu page downloaded 19.5 MB of 3D, more
  than before: both the original and the low-poly onion rings and nuggets.
- Error: none on screen. Found by listing the `.glb` files the live menu page downloads.
- Cause: menu items in the database store a full path (`/3d-models/onion_rings_extra.glb`), and
  the menu cards (`SimpleModelCanvas`) used it directly, skipping `lib/modelPaths.ts`. My check
  before #36 only searched the code for paths, so `waffles.glb` also looked unused.
- Fix: `resolveModelPath` sends database paths through the same choice, for both the "does it
  exist" check and the load; waffles got their 0.05 copy. Menu page now 10.6 MB.
  `.vercelignore` keeps the replaced originals off Vercel. Test:
  `e2e/regressions/lowpoly-models-only.spec.ts` (failed on /menu before the fix).
- Lesson: "unused" means checked where the site really runs, not only searched in the code.
  Data (database rows) can point at files too: list what the live page actually downloads.

## 2026-12-08 — Sticky header showed while the main header was still on screen

- Symptom: on the homepage the pink sticky header slid in as soon as I scrolled, under the
  main header that was still visible. On /menu it came late instead.
- Error: test `sticky header on / ...`: "scrolled 100px, main header visible: true".
- Cause: the sticky header used a fixed rule (`scrollY > 99`), but the main header sits at a
  different height on each page (lower on the homepage). Also the homepage rendered a second
  `<StickyHeader />` on top of the layout's one.
- Fix: the main Header reports with an IntersectionObserver whether it's on screen
  (`lib/useMainHeaderStore.ts`); the sticky header shows only when it's gone. Duplicate removed.
  New 404 page with the main header, so pages without one still have navigation. PR #30.
- Lesson: watch the thing itself (is the header visible?) instead of guessing with a number.
  A test that waits a fixed time can pass on a moment in between: wait until things stop moving.

## 2026-12-08 — Account page: no live status, blank moment, footer jumped up

- Symptom: an order's status on /account only changed after a refresh. While loading, the
  page was empty and the footer jumped to the top.
- Error: none. Tests: "status updates without a refresh" and "footer stays at the bottom" (footer top 0).
- Cause: the page loaded orders once and never listened. While loading it returned `null`.
  A failed request showed "No orders yet".
- Fix: Supabase Realtime for the user's own orders (unique channel name per visit, reload once
  listening, only known statuses), 8 s limit, error message, page frame kept while loading. PR #29.
- Lesson: realtime-js reuses a channel with the same name; a quick leave-and-return then breaks
  it. Add `Date.now()` to the name, as the order tracker does.

## 2026-12-08 — Auto-merge merged without waiting for CI

- Symptom: `gh pr merge --auto` on #26 merged at once, before CI ran on the updated branch.
- Error: later, on #27: "Auto merge is not allowed for this repository".
- Cause: main had no branch protection, so there were no required checks to wait for.
- Fix: branch protection on main (required check `check`, branch must be up to date) and
  auto-merge allowed in the repo settings.
- Lesson: before trusting auto-merge, check the PR says "BLOCKED" (waiting) and not merged.

## 2026-12-06 — A guest's order tracker never moved (#38)

- Symptom: after a guest order, the tracker on /order-confirmation stayed on "Received".
- Error: none shown; the live update never arrived.
- Cause: guests can't read the `orders` table (row-level security), so Realtime sent them nothing.
- Fix: `get_order_status(order_id)` in the database returns only the status of one known order;
  the tracker asks it every 15 s. SQL in `supabase/policies/2026-12-06-guest-order-status.sql`. PR #27.
- Lesson: Realtime follows the same read rules as normal requests. Test as a guest too.

## 2026-12-06 — The loading screen could stay forever (#3)

- Symptom: if the menu request never answered, the loading screen never went away.
- Error: test `03-menu-loading-limit`: loading screen still visible.
- Cause: no time limit on the menu request or on the loading screen.
- Fix: the menu request gives up after 8 s with "Try again"; the loading screen hides after
  8 s at most. A redirect in the first 1.5 s is no longer missed. PR #26.
- Lesson: never let the page wait on an outside service without a time limit.

## 2026-12-06 — A failed 3D model blanked the page (#2, #29)

- Symptom: a 3D model that failed to load broke the whole page, not only its box.
- Error: test `02-29-3d-fallback`: page content missing.
- Cause: only the homepage hero had an error boundary around its 3D canvas.
- Fix: all 6 canvases use `SafeCanvas`, which shows 🍔 "Burger failed to load" in the box. PR #25.
- Lesson: anything that can fail on its own (3D, outside scripts) gets its own error boundary.

## 2026-12-06 — New admin items didn't show on the menu (#18)

- Symptom: items added in the admin never appeared on the menu.
- Error: none.
- Cause: the admin offered categories (burgers, specials, sides) that the menu doesn't show.
- Fix: one shared list in `lib/menuCategories.ts` used by the menu, admin and menu card. PR #24.
- Lesson: one list in one place; two copies drift apart.

## 2026-12-06 — Any logged-in customer could act as admin (#37)

- Symptom: found while reading the database rules for #36: customers could change orders,
  menu, settings and challenge, and could open `/admin`.
- Error: none shown. Rules said `auth.role() = 'authenticated'`; `proxy.ts` only checked "logged in".
- Cause: "logged in" was used to mean "admin", but anyone can sign up on `/account`.
- Fix: `is_admin()` in the database (one place for the admin email), admin-only write rules,
  and `proxy.ts` asks `is_admin()`. SQL + undo in `supabase/policies/`. PR #21.
- Lesson: logged in ≠ allowed. Protect data in the database, not only in the pages.

## 2026-12-06 — Every guest order was refused by the database (#36)

- Symptom: on the #19 preview, Place Order always showed the new error message, even online.
- Error: `401` and `new row violates row-level security policy for table "orders"` (code 42501)
- Cause: guests may INSERT orders but not SELECT them. Checkout asked for the new row back
  (`.select("id")`, added 2026-07-25); reading it back is refused, so the whole save fails.
  #19 had hidden this by showing "Order confirmed" anyway.
- Fix: the browser makes the id (`crypto.randomUUID()`), inserts it, and reads nothing back. PR #20.
- Lesson: in Supabase, `insert().select()` needs a SELECT rule too. Test as a guest, not only
  logged in. Errors that are only logged can hide bigger bugs for months.

## 2026-12-05 — Failed orders looked successful, double-clicks saved twice (#19)

- Symptom: if the database refused an order, the customer still saw "Order confirmed".
  Clicking Place Order twice quickly could save the same order twice.
- Error: test `#19 a failed order stays on checkout and says so`: no message, page left checkout.
- Cause: the insert error was only written to the console (`console.error`), then the code went on
  to the confirmation page anyway. The button had no "saving" lock.
- Fix: on error, stay on checkout and show "We couldn't place your order. Nothing was charged.
  Please try again."; the button is disabled and says "Placing order…" while saving.
  Branch `fix/19-checkout-failed-order`.
- Lesson: `console.error` is not error handling: the user must see it. Lock any button that saves.

## 2026-12-05 — Checkout saved amounts with float noise (#32)

- Symptom: an order shown as "$8.09" was saved as `8.091000000000001`.
- Error: click-through test: `"total": 8.091000000000001` (expected `8.09`)
- Cause: amounts were computed with plain decimals and only rounded for display (`toFixed`).
- Fix: `lib/money.ts` `toCents`; subtotal, tip, discount and total are rounded once and the same
  values are shown and saved. Branch `fix/32-round-order-amounts`.
- Lesson: round money to cents where it is computed, not only where it is displayed.

## 2026-12-05 — Homepage asked for a missing 3D model (#9)

- Symptom: a 404 for `/3d-models/burger1.glb` on every homepage visit.
- Error: test `#9 homepage only asks for 3D models that exist`: `["/3d-models/burger1.glb"]`
- Cause: `useGLTF.preload` pointed to an old file name; the hero uses `burger.glb`.
- Fix: preload `burger.glb`. Branch `fix/9-hero-preload`.
- Lesson: keep the preload next to the `useGLTF` call that uses the same path.

## 2026-12-05 — Footer "Contact" went to a 404 (#21)

- Symptom: clicking Contact in the footer showed "page not found".
- Error: test could not reach the homepage contact form.
- Cause: the footer linked to `/contact`; the contact form lives at `/#contact` (the nav was right).
- Fix: `/#contact` in `Footer.tsx`. Branch `fix/21-footer-contact-link`.
- Lesson: one list of site links shared by nav and footer would prevent this drift.

## 2026-12-05 — Secret menu link appeared late in the nav (#33)

- Symptom: after the right code, "🔒 Secret Menu" only showed up after changing page.
- Error: test: nav link `element(s) not found` right after unlocking.
- Cause: `SecretLock` sends a `secretMenuUnlocked` event, but Nav and MobileMenu never listened for it.
- Fix: both listen for it. Branch `fix/33-nav-secret-link`.
- Lesson: when a component sends a custom event, search for who should receive it.

## 2026-12-05 — Cart drawer stayed open on checkout (#34)

- Symptom: after "Proceed to Checkout", the bag stayed open under the floating nav.
- Error: test: drawer count `Expected: 0, Received: 1` on `/checkout`.
- Cause: the checkout link changed page, but nothing closed the drawer (its open state lives in the store).
- Fix: the link also calls `toggleCart`. Branch `fix/34-close-cart-on-navigation`.
- Lesson: UI that lives in a global store (drawers, menus) must be closed on purpose when leaving.

## 2026-12-05 — Leaving /admin crashed the whole site (#1)

- Symptom: going from the admin area to another page inside the app showed "This page couldn't load".
- Error: React "Rendered more hooks than during the previous render" (lint: `react-hooks/rules-of-hooks` ×4)
- Cause: `StickyHeader` returned early on `/admin` before four `useEffect` calls, so the number of
  hooks changed between renders. The header stays mounted across pages, so React noticed.
- Fix: the `/admin` check moved below all hooks. Branch `fix/1-header-hooks-order`.
- Lesson: never `return` before a hook. Lint "rules of hooks" errors are real crashes.
