# Health check — 2026-12-04

A review of the whole project: what can break the demo, what should be fixed,
and which safety nets are missing. This is a demo project, so accessibility
was out of scope.

**Summary: 28 items.** 4 critical, 7 to fix, 6 safety nets to add (items 1–17, first pass),
plus 11 more found while writing [FEATURES.md](../FEATURES.md) (items 18–28).
Items 29–39 were found later by the tests and preview checks (2026-12-05).

## At a glance (updated 2026-12-05)

**28 of 39 done** (1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 18, 19, 21, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39). **11 open:**

- 🔴 **Visitors notice these: fix first**
  none left
- 🧹 **Housekeeping: mostly small**
  10 function order ·
  14 `.env.example` · 16 pin Node · 17 docs (almost done) · 20 Supabase errors ignored
- 🤔 **Need a decision first**
  22 cart merges versions ⚠️ · 23 small card tilt ⚠️ · 25 texts vs code · 26 unused admin fields ·
  15, 24: "real shop" safety, maybe skip (permanent demo)

Keep this list in step with the ✅ marks below when an item is closed.

What was run:

| Check | Result |
|-------|--------|
| `next build` | ✅ passes |
| `tsc --noEmit` | ✅ passes |
| `eslint .` | ❌ 70 errors, 1,027 warnings (most warnings come from `public/draco/`) |
| `npm audit --omit=dev` | ❌ 2 critical, 6 high, 2 moderate |
| Tests | none exist |

Status key: ⬜ open · ✅ fixed (with a link to the DEBUG or DEVLOG entry)

---

## 🔴 Critical: can break the demo now

### 1. Header crashes after leaving `/admin` ✅ (2026-12-05, PR #11)
- **Where:** `components/global/StickyHeader/StickyHeader.tsx:49`
- **What:** `if (pathname.startsWith("/admin")) return null;` runs *before* four `useEffect` calls.
- **Why it breaks:** React needs hooks to run in the same order on every render.
  The header lives in the root layout, so it stays mounted while you navigate.
  Going from `/admin` to `/` changes the number of hooks, and React throws
  "Rendered more hooks than during the previous render".
- **Lint:** 4× `react-hooks/rules-of-hooks`
- **Fix:** move the `/admin` check below all hooks (just before `return (`).

### 2. One failed 3D model blanks the whole page ✅ (2026-12-08, PR #25)
- **Where:** the 6 `<Canvas>` components: Hero, BurgerCanvas, BurgerChallengeTeaser,
  ChallengeBurgerScene, SecretBurgerCanvas, SimpleModelCanvas
- **What:** only Hero is wrapped in `BurgerErrorBoundary`. There is no `app/error.tsx`
  or `app/global-error.tsx`.
- **Why it breaks:** if a GLB fails to load, or a phone can't create a WebGL context,
  the error goes all the way up and the page goes white.
- **Fix:** move `BurgerErrorBoundary` to `components/global/` and wrap every Canvas
  in it. Add `app/error.tsx` as the last line of defence.

### 3. Menu page can get stuck on the loading screen ✅ (2026-12-08, PR #26)
- **Where:** `components/menu/MenuPage/MenuPage.tsx:108` and `:147`, `components/global/LoadingScreen/LoadingScreen.tsx`
- **What:** the loader only hides when `isPageReady` becomes true, which happens only
  after the Supabase requests finish. Nothing gives up after a set time.
- **Why it breaks:** if Supabase is slow, hangs, or the project is paused (free Supabase
  projects pause after about a week without use), the loader spins forever.
- **Fix:** add a maximum wait (for example 8 s) to the loading screen, and a time limit on
  Supabase requests (`.abortSignal(AbortSignal.timeout(...))`). Show the error state
  instead of spinning forever.
- **Second way to get stuck (found by CI, 2026-12-05):** open `/secret-menu` without access.
  It redirects to `/menu` during the first 1.5 s of the loading screen; `LoadingScreen.tsx` then
  sees a page change it missed (`prevPathname` was never updated), shows itself again and
  never hides. Happens on slow machines (CI), rarely on a fast Mac.
- **Proof when fixed:** turn the `test.fixme` "secret menu: no entry without unlocking" in
  `e2e/flows.spec.ts` back into a normal test; it must pass on CI.

### 4. Any logged-in customer can open `/admin` ✅ (2026-12-06, PR #21, same as #37)
- **Where:** `proxy.ts:35`
- **What:** the proxy only checks that *a* user is logged in, not that the user is an admin.
  Customer signup exists, so every customer passes.
- **Note:** for a demo this may be fine on purpose (visitors can try the admin side).
  Decide, then either add an admin check or write down the choice as an ADR.

---

## 🟡 Should fix

### 5. Security updates ✅ (2026-12-06, PR #23; `pnpm audit --prod` clean on 2026-12-08)
- `npm audit` reports 2 critical and 6 high issues.
- Most go away by updating `next` 16.2.4 → 16.5.x (which also updates `eslint-config-next`) and `zod` → 4.6.6+.
- Never use `--force`. Run `npm audit` again after updating.

### 6. Lint: 70 errors ✅ (2026-12-09, PRs #37 and #39: 0 errors)
- 11 errors and ~1,000 warnings come from `public/draco/*`, library files that lint
  shouldn't check. Add `"public/draco/**"` to `globalIgnores` in `eslint.config.mjs`.
- The remaining ~59 errors are in our components:

| Rule | Count | Meaning |
|------|-------|---------|
| `react-hooks/set-state-in-effect` | 14 | setState directly inside an effect causes an extra render |
| `@typescript-eslint/no-explicit-any` | 11 | `as any` on `useGLTF` results and Supabase data |
| `react/no-unescaped-entities` | 10 | `'` in JSX text (style; easy fix) |
| `react-hooks/purity` | 7 | `Math.random()` / `Date.now()` during render, so the value changes on every render |
| `react-hooks/immutability` | 7 | changing values returned by hooks (e.g. the cached GLB scene, camera) |
| `react-hooks/refs` | 5 | reading `ref.current` during render |
| `react-hooks/rules-of-hooks` | 4 | see item 1 (real crash) |
| `prefer-const` | 1 | `proxy.ts:12` |

### 7. Two lockfiles ✅ (2026-12-04, [ADR 0001](../decisions/0001-pnpm-only.md))
- Both `package-lock.json` and `pnpm-lock.yaml` exist. The README uses pnpm.
- **Fix:** keep `pnpm-lock.yaml`, delete `package-lock.json`, and add
  `"packageManager"` to `package.json`.

### 8. Heavy, uncompressed 3D models ✅ (2026-12-09, PRs #36 and #40: low-poly copies, ADR 0002)
- `public/3d-models/` is 28 MB. `burger.glb` (7.2 MB) and `onion_rings_extra.glb` (7.5 MB)
  are not Draco- or meshopt-compressed.
- Slow first load on phones, and it uses up Vercel bandwidth.
- **Careful:** the README notes that Draco compression once corrupted the models.
  Always compress a *copy*, check it in the browser, then replace the original.

### 9. Preload of a model that doesn't exist ✅ (2026-12-05, PR #15)
- `components/homepage/Hero/Hero.tsx:314` preloads `/3d-models/burger1.glb`. The file doesn't exist.
- **Fix:** preload `burger.glb` (the one Hero actually uses).

### 10. Function used before it's declared ⬜
- `components/menu/MenuPage/MenuPage.tsx:120` calls `isItemAvailableNow`, which is declared on line 131.
- It works today only because the effect runs later. It's fragile.
- **Fix:** move the function to a plain module (e.g. `lib/menuUtils.ts`); it is also easy to unit test there.

### 11. Uncommitted work on `main` ✅ (2026-12-04, PR #2: contact spacing kept; the WebGL handler was dropped as redundant)
- `components/global/BurgerCanvas/BurgerCanvas.tsx` and
  `components/homepage/Contact/Contact.module.scss` have unsaved changes on `main`.
- **Fix:** move them to a branch, then commit or discard on purpose.

---

## 🛡️ Safety nets to add (not new features)

### 12. CI ✅ (2026-12-05: type check, build and Playwright tests on every PR, macOS runner; lint after #6)
GitHub Actions on every pull request: lint, type check, build (and tests once they exist).

### 13. One Playwright smoke test ✅ (2026-12-05: PR #4 screenshot tests for 6 pages × 2 sizes; click-through tests for cart, checkout and secret menu)
A real browser goes through: home → menu → build a burger → checkout → confirmation.
Mock Supabase with `page.route`. This catches crashes like item 1 before a demo.

### 14. `.env.example` and clear errors for missing env vars ⬜
- The README says `cp .env.example .env.local`, but the file doesn't exist.
- `lib/supabase.ts`, `lib/supabaseServer.ts` and `proxy.ts` use `process.env.X!`. If a
  variable is missing, the error is cryptic. Read them once in one place and throw
  "Missing env var: NEXT_PUBLIC_SUPABASE_URL" (names only, never values).

### 15. Database schema in the repo ⬜
The tables, RLS policies and Realtime settings only live in Supabase. If the project is
deleted or lost, the app can't be rebuilt. Export the schema to `supabase/schema.sql`.

### 16. Pin the Node version ⬜
- Next 16 needs Node 20.9+. Local Node is 22.
- Add `.nvmrc` (`22`), `"engines"` in `package.json`, and set `@types/node` to `^22`.

### 17. Project docs ⬜
`docs/DEVLOG.md` and `docs/DEBUG.md` were created with this review. Keep them updated
after each task and each bug fix.

---

## 🔍 Found while mapping features (second pass)

Found by reading every component for [FEATURES.md](../FEATURES.md).
⚠️ = fixing it changes how the site behaves or looks, so decide first.

### 18. New menu items from admin never show on the menu ✅ (2026-12-08, PR #24)
- **Where:** `components/admin/MenuDrawer/MenuDrawer.tsx` (`CATEGORIES`, `EMPTY_ITEM.category`)
- **What:** the drawer offers `burgers`, `specials`, `sides`, `desserts`, `breakfast`, default `burgers`.
  The menu page only shows `single`, `meal`, `breakfast`, `extras`, `sauces`, `desserts`.
- **Why it breaks:** "+ Add Item" saves a `burgers` item, and the menu skips it. The bun/ingredient
  fields only appear for `burgers`/`specials`. Editing an existing `single` item shows the wrong category in the dropdown.
- **Fix:** one shared list of categories used by both. ⚠️

### 19. Checkout: failed orders look successful, and double-clicks duplicate ✅ (2026-12-06, PR #20)
- **Where:** `components/checkout/CheckoutPage.tsx` (Place Order `onClick`)
- **What:** if the insert into `orders` fails, it only `console.error`s and still goes to the
  confirmation page (with no stepper). The button has no "placing…" lock.
- **Fix:** on error, stay and show a message; disable the button while saving.

### 20. Supabase errors ignored across the app ⬜
- **Where:** admin saves (AdminMenu, MenuDrawer, AdminSettings, AdminChallenge, AdminOrders),
  contact form, KitchenStatus, BurgerOfTheDay, CodeReveal, SecretLock, account page
- **What:** `await supabase…` results are not checked, so "Updated! ✅" shows even when the
  database refused (e.g. RLS, paused project). Reads fail silently into empty UI.
- **Fix:** check `error` and show `toast.error(...)`. One small helper avoids repeating it.

### 21. Footer "Contact" goes to a 404 ✅ (2026-12-05, PR #14)
- **Where:** `components/global/Footer/Footer.tsx` (`NAV_LINKS`)
- **What:** links to `/contact`; the real target is `/#contact` (as in the nav).

### 22. Cart merges different versions of the same item ⬜ ⚠️
- **Where:** `lib/useCartStore.ts` (`addItem` matches on `id` only)
- **What:** a 202 with extra cheese (item page) and a plain 202 (menu card) share the same
  `id`, so they become one line, keeping the first one's price, toppings and sides.
- **Fix:** build the cart line id from item id + ingredients + sides.

### 23. Small card tilt condition is always true ⬜ ⚠️
- **Where:** `components/menu/SmallCard/SmallCard.tsx` (`rotation` prop)
- **What:** `item.category === "sauces" || "dessets"` is always truthy (a non-empty string), and
  `dessets` is misspelled, so every small card gets `[0.5, 0, 0]`.
- **Note:** fixing it **changes how extras look**. Decide which tilt you actually want.
  2026-12-05: the intended tilt was tried on the extras and rejected. Keep `[0.5, 0, 0]` for them (see item 31).

### 24. Builder share links aren't validated ⬜
- **Where:** `components/burgerBuilder/BuildPage/BuildPage.tsx` (`parseIngredientsFromParams`),
  same parsing copied in `BurgerOfTheDay.tsx`
- **What:** `/build?pattyCount=999` skips the max; `?pattyCount=abc` gives `NaN`; any `bunType`
  string is accepted. Same for the saved `burgerBuilder` in localStorage.
- **Fix:** one zod schema in `lib/` (clamp to max, fall back to defaults), used by both. Unit-test it.

### 25. Text and settings that don't match the code ⬜ (verify)
- README says the secret menu lasts **24 h**; code says **4 h** (`lib/secretMenuUtils.ts`).
- Admin Settings says the password "auto-expires at midnight", but `password_updated_at` is
  written and never read in the app (check if a Supabase job does it).
- Admin Settings mentions "checkout time slots"; checkout has none.
- Burger of the Day: a custom build has price `$0` unless a discount is set; the
  `burger_of_the_day_end_*` settings are fetched but the countdown always targets midnight.
- `MenuFilters` has a "Drinks" label, but the menu has no drinks category.
- `Nav.tsx` comment says "every 30 seconds"; the code says 3 s (MobileMenu uses 30 s).

### 26. Admin challenge fields that don't appear anywhere ⬜ (verify)
- `patty_count`, `total_attempts` and `hall_of_fame` are saved in Admin → Challenge but no public
  page reads them. The challenge stats (2,847 attempts etc.) are hard-coded.
- The README says the leaderboard is fetched from Supabase. Either show them or remove the fields.

### 27. Challenge clouds rebuild GPU objects every render ✅ (2026-12-10)
- **Where:** `components/challenge/ChallengeBurgerScene/ChallengeBurgerScene.tsx` (`Cloud`)
- **What:** `new MeshToonMaterial(...)` and `new SphereGeometry(...)` run on every render and
  are never disposed. That's a slow memory leak on the GPU.
- **Fix:** `useMemo` them (and dispose on unmount). No visual change.
- **Measured first (2026-12-10):** on the live page the GPU buffer count stayed at 20 while idle,
  scrolling and clicking: nothing makes the clouds re-render, so the leak never really happened.
  Tidied anyway (`useMemo` + `dispose`) so the code doesn't look like a leak to the next reader.

### 28. Debug leftovers in production ✅ (2026-12-09)
- `DevShortcut` (Ctrl+Shift+K) is mounted for every visitor. Fine for a demo, but only
  render it in development if you don't want visitors to skip the trail.
  **Decision:** kept on purpose: the e2e tests and the README screenshot script use it on the
  production build. Only its console message was removed.
- `console.log("LOGIN SUCCESS")` in `AdminLogin.tsx`: removed.
- `FORCE_SHOW_ALL_TIMES` (menu ignored opening hours): replaced by greyed-out breakfast cards
  outside their hours (branch `feat/breakfast-hours`).

### 29. One loading 3D model blanks the whole page ✅ (2026-12-08, PR #25)
- **Found by:** the screenshot tests (2026-12-05).
- **What:** React Three Fiber's `<Canvas>` uses Suspense. While *any* `.glb` is still loading,
  it suspends the whole page above it, including the `LoadingScreen`. On a slow connection
  visitors see nothing until every model (28 MB, item 8) has arrived.
- **Fix:** wrap each canvas's 3D content in its own `<Suspense fallback={null}>` inside the
  `<Canvas>`, so only that box waits. Check with the screenshot tests (no visual change expected
  once loaded). Shrinking the models (item 8) helps too.

### 30. House Sauce has no 3D model ✅ (2026-12-05: replaced by Garlic Mayo and Hot Honey; all sauces $0.50)
- **Found by:** checking the PR #4 preview (2026-12-05).
- **What:** the `house-sauce` menu item points to `/3d-models/house_sauce.glb`, which doesn't exist,
  so its card shows an empty box. `garlic_mayo.glb` and `hot_honey.glb` exist but no item uses them.
- **Decision:** replace House Sauce with **Garlic Mayo** and **Hot Honey**. A preview with fake data
  (database untouched) showed both models look right next to the other sauces.
- **To do:** choose their price (House Sauce is $0.50, the other sauces $0.00), then change the
  `menu_items` rows (database change: ask first). The admin "+ Add Item" can't save sauces yet (item 18).
  After that, record the test data again (`pnpm e2e:record`) and update the menu screenshots.

### 31. Fries look tilted on the small extras card ✅ (2026-12-05: couldn't reproduce; looks fine on the live site)
- **Found by:** checking the PR #4 preview (2026-12-05). Only on the small card in Extras;
  fries elsewhere (meal scenes) look fine.
- **Tried:** the intended tilt from item 23 (`[0.3, 0.3, 0]` for extras). Rejected: it looked worse.
- **Unclear:** in a test-browser picture at desktop size the fries looked fine, so the problem may
  depend on device or screen size. **Next:** a screenshot from the device where it looks wrong.
- **Related:** item 23. When fixing the typo there, keep the current tilt for extras.

### 32. Order amounts saved without rounding to cents ✅ (2026-12-05, PR #16)
- **Found by:** the checkout click-through test (2026-12-05).
- **Where:** `components/checkout/CheckoutPage.tsx` (Place Order → `orders` insert)
- **What:** the screen rounds with `toFixed(2)`, but the saved numbers are raw. $8.99 with 10% off
  is saved as `total: 8.091000000000001` while the button says "$8.09". Subtotal, discount and tip
  can be off the same way, so Admin → Orders shows odd amounts.
- **Fix:** round each amount to cents once (e.g. a small `toCents` helper in `lib/`, unit-tested)
  and use the same values for the screen and the insert. Then make the check in
  `e2e/flows.spec.ts` strict (`toBe(8.09)`).

### 33. Nav secret link appears only after changing page ✅ (2026-12-05, PR #13)
- **Found by:** the secret menu click-through test (2026-12-05).
- **Where:** `components/global/Header/Nav/Nav.tsx` (and probably `StickyHeader`, `MobileMenu`)
- **What:** after the right code, `SecretLock` sends a `secretMenuUnlocked` event, but the nav only
  checks on page change (and listens for `secretMenuExpired`). So "🔒 Secret Menu" shows up
  only after moving to another page or refreshing.
- **Fix:** also listen for `secretMenuUnlocked` and show the link. Then move the nav check in
  `e2e/flows.spec.ts` up to right after unlocking.

### 34. Cart drawer stays open after "Proceed to Checkout" ✅ (2026-12-05, PR #12)
- **Found by:** checking the PR #7 preview (2026-12-05). Already on the live site.
- **Where:** `lib/useCartStore.ts` (`isOpen`), `components/global/CartDrawer/CartDrawer.tsx`
- **What:** "Proceed to Checkout" is a link that changes the page, but nothing closes the drawer.
  It stays open on `/checkout`, under the floating nav. While it's open, the page scroll is
  blocked (`CartDrawer.tsx:32`), so checkout may not scroll either (not checked yet).
- **Fix:** close the drawer when the page changes (or on the checkout link click).
  Test first: open the bag → Proceed to Checkout → the drawer is gone and the page scrolls.

### 35. Footer links don't respond on the menu page ✅ closed: not reproduced by hand (2026-12-05)
- **Found by:** a test probe while fixing #21 (2026-12-05).
- **What:** on `/menu`, clicking a footer link (Contact, Challenge) didn't change page in the
  test browser; from `/build` and `/challenge` they work. Possibly the menu's category tracking
  (`?category=…` in the address) overrides the click. **Not confirmed by hand yet.**
- **Result:** tried by hand on the menu page (2026-12-05): all footer links work. Only the
  test browser, which clicks right after scrolling, hit it. Possible cause if it ever shows up:
  `MenuPage.tsx` calls `router.replace(?category=…)` while scrolling, which can win over a click.

---

### 36. Guest orders refused by the database ✅ (2026-12-06, PR #20)
- **Found by:** testing the #19 fix on the preview.
- **What:** `new row violates row-level security policy for table "orders"` (401). Guests may
  insert orders but not read them; checkout asked to read the new row back (`.select("id")`,
  since 2026-07-25), so every guest order failed, hidden by #19.
- **Fix:** the browser makes the id (`crypto.randomUUID()`) and nothing is read back.

### 37. Any logged-in user can update or delete any order ✅ (2026-12-06, PR #21)
- **Where:** Supabase RLS on `orders`: "Authenticated users can update orders" and
  "Authenticated users can delete orders" (role `public`).
- **What:** probably lets *any* signed-in customer change or delete *anyone's* orders, not only admins.
- **Fix:** limit UPDATE and DELETE to admins (same check as "Admin can read all orders").
  Database change: needs a decision and a careful test. Ties in with #15 (schema in the repo).
- **Done:** also menu_items, restaurant_settings, challenge, and `/admin` itself (proxy.ts).
  `is_admin()` + rules in `supabase/policies/2026-12-06-admin-only-writes.sql` (with undo).

### 38. Guests' live order tracker can't read their order ✅ (2026-12-08, PR #27)
- **Where:** `components/order/OrderStepper/OrderStepper.tsx` reads `orders` by id.
- **What:** guests can't read orders (RLS), so the stepper probably shows no updates for them.
- **Next:** check on the preview as a guest; decide how guests should see their status.

### 39. Closed or sold-out items can still be ordered ✅ (2026-12-09, branch `feat/checkout-availability`)
- **Found by:** the code review of `feat/breakfast-hours`.
- **What:** the menu card now blocks closed (breakfast after 11:00) and sold-out items, but they
  still reach the cart in 3 ways: the item page by its address (`ItemDetailPage.tsx` checks
  neither), Burger of the Day (admin can pick a breakfast item; `BurgerOfTheDay.tsx` doesn't check),
  and a cart saved earlier (kept in the browser; checkout doesn't check again).
- **Fix:** one check at checkout: "is everything in the cart still available?" (`lib/menuHours.ts`
  + `is_sold_out`), with a clear message and the item removable. About 30–45 minutes.
- **Done:** `lib/cartAvailability.ts` + checkout checks on open and on Place Order; test
  `e2e/checkout-availability.spec.ts`. Not in the database itself (see item 15).

## Suggested order

Safety net first (12, 13), so every fix can be checked for changes in look or behaviour:

13 + 12 → 1 → 2 → 3 → 19 → 34 → 32 → 18 → 6 (lint ignore + rules of hooks) → 5 → 20 → 21 → 11 → 7 → 14 → 16 → 9 → 10 → 24 → 27 → 22 → 15 → 8 → 29 → 30 → 33 → 4 → 23 → 25 → 26 → 28

Items marked ⚠️ change behaviour or looks on purpose: decide before fixing.
