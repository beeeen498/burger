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
