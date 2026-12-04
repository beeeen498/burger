# Health check — 2026-12-04

A review of the whole project: what can break the demo, what should be fixed,
and which safety nets are missing. This is a demo project, so accessibility
was out of scope.

**Summary: 17 items.** 4 critical, 7 to fix, 6 safety nets to add.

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

### 1. Header crashes after leaving `/admin` ⬜
- **Where:** `components/global/StickyHeader/StickyHeader.tsx:49`
- **What:** `if (pathname.startsWith("/admin")) return null;` runs *before* four `useEffect` calls.
- **Why it breaks:** React needs hooks to run in the same order on every render.
  The header lives in the root layout, so it stays mounted while you navigate.
  Going from `/admin` to `/` changes the number of hooks, and React throws
  "Rendered more hooks than during the previous render".
- **Lint:** 4× `react-hooks/rules-of-hooks`
- **Fix:** move the `/admin` check below all hooks (just before `return (`).

### 2. One failed 3D model blanks the whole page ⬜
- **Where:** the 6 `<Canvas>` components: Hero, BurgerCanvas, BurgerChallengeTeaser,
  ChallengeBurgerScene, SecretBurgerCanvas, SimpleModelCanvas
- **What:** only Hero is wrapped in `BurgerErrorBoundary`. There is no `app/error.tsx`
  or `app/global-error.tsx`.
- **Why it breaks:** if a GLB fails to load, or a phone can't create a WebGL context,
  the error goes all the way up and the page goes white.
- **Fix:** move `BurgerErrorBoundary` to `components/global/` and wrap every Canvas
  in it. Add `app/error.tsx` as the last line of defence.

### 3. Menu page can get stuck on the loading screen ⬜
- **Where:** `components/menu/MenuPage/MenuPage.tsx:108` and `:147`, `components/global/LoadingScreen/LoadingScreen.tsx`
- **What:** the loader only hides when `isPageReady` becomes true, which happens only
  after the Supabase requests finish. Nothing gives up after a set time.
- **Why it breaks:** if Supabase is slow, hangs, or the project is paused (free Supabase
  projects pause after about a week without use), the loader spins forever.
- **Fix:** add a maximum wait (for example 8 s) to the loading screen, and a time limit on
  Supabase requests (`.abortSignal(AbortSignal.timeout(...))`). Show the error state
  instead of spinning forever.

### 4. Any logged-in customer can open `/admin` ⬜
- **Where:** `proxy.ts:35`
- **What:** the proxy only checks that *a* user is logged in, not that the user is an admin.
  Customer signup exists, so every customer passes.
- **Note:** for a demo this may be fine on purpose (visitors can try the admin side).
  Decide, then either add an admin check or write down the choice as an ADR.

---

## 🟡 Should fix

### 5. Security updates ⬜
- `npm audit` reports 2 critical and 6 high issues.
- Most go away by updating `next` 16.2.4 → 16.5.x (which also updates `eslint-config-next`) and `zod` → 4.6.6+.
- Never use `--force`. Run `npm audit` again after updating.

### 6. Lint: 70 errors ⬜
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

### 7. Two lockfiles ⬜
- Both `package-lock.json` and `pnpm-lock.yaml` exist. The README uses pnpm.
- **Fix:** keep `pnpm-lock.yaml`, delete `package-lock.json`, and add
  `"packageManager"` to `package.json`.

### 8. Heavy, uncompressed 3D models ⬜
- `public/3d-models/` is 28 MB. `burger.glb` (7.2 MB) and `onion_rings_extra.glb` (7.5 MB)
  are not Draco- or meshopt-compressed.
- Slow first load on phones, and it uses up Vercel bandwidth.
- **Careful:** the README notes that Draco compression once corrupted the models.
  Always compress a *copy*, check it in the browser, then replace the original.

### 9. Preload of a model that doesn't exist ⬜
- `components/homepage/Hero/Hero.tsx:314` preloads `/3d-models/burger1.glb`. The file doesn't exist.
- **Fix:** preload `burger.glb` (the one Hero actually uses).

### 10. Function used before it's declared ⬜
- `components/menu/MenuPage/MenuPage.tsx:120` calls `isItemAvailableNow`, which is declared on line 131.
- It works today only because the effect runs later. It's fragile.
- **Fix:** move the function to a plain module (e.g. `lib/menuUtils.ts`); it is also easy to unit test there.

### 11. Uncommitted work on `main` ⬜
- `components/global/BurgerCanvas/BurgerCanvas.tsx` and
  `components/homepage/Contact/Contact.module.scss` have unsaved changes on `main`.
- **Fix:** move them to a branch, then commit or discard on purpose.

---

## 🛡️ Safety nets to add (not new features)

### 12. CI ⬜
GitHub Actions on every pull request: lint, type check, build (and tests once they exist).

### 13. One Playwright smoke test ⬜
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

## Suggested order

1 → 2 → 3 → 6 (lint ignore + rules of hooks) → 5 → 11 → 7 → 14 → 16 → 12 → 13 → 9 → 10 → 15 → 8 → 4
