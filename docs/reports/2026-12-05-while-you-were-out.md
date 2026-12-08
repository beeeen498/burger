# While you were out — 2026-12-05

**Short version:** I fixed 6 bugs. Each fix is on its own branch, only on your computer.
Nothing is pushed, nothing is merged. The live site is the same as before.
All tests pass with all 6 fixes together (20 passed, 0 failed). The screenshots did not change,
so the site looks exactly the same.

---

## The 6 fixes

### 1. Header crash (#1)
- **Bug:** going from the admin area to another page broke the whole site.
  The page said "THIS PAGE COULDN'T LOAD".
- **Solution:** a line in the header was in the wrong place. React needs it at the end.
  I moved it down.
- **Branch:** `fix/1-header-hooks-order`

### 2. Bag stays open at checkout (#34)
- **Bug:** you open the bag and click "Proceed to Checkout". The bag stays open on the checkout page.
- **Solution:** that button now also closes the bag.
- **Branch:** `fix/34-close-cart-on-navigation`

### 3. Secret menu link shows late (#33)
- **Bug:** after the right code, the "🔒 Secret Menu" link only appeared after you went to another page.
- **Solution:** the nav and the phone menu now listen for "unlocked" and show the link right away.
- **Branch:** `fix/33-nav-secret-link`

### 4. Footer "Contact" goes nowhere (#21)
- **Bug:** "Contact" in the footer opened a "page not found".
- **Solution:** it now goes to the contact form on the homepage, the same as the top menu.
- **Branch:** `fix/21-footer-contact-link`

### 5. A 3D model that doesn't exist (#9)
- **Bug:** every homepage visit asked for a burger file that doesn't exist (`burger1.glb`).
- **Solution:** it now asks for the real file (`burger.glb`).
- **Branch:** `fix/9-hero-preload`

### 6. Strange prices in orders (#32)
- **Bug:** an order shown as $8.09 was saved as $8.091000000000001.
- **Solution:** all prices are now rounded to cents before they are shown and saved.
- **Note:** in rare cases the total on screen could move by 1 cent. It's more correct now.
- **Branch:** `fix/32-round-order-amounts`

---

## Tests

- Every fix has a test. I checked that each test **failed before** the fix and **passes after** it.
- New test files are in `e2e/regressions/` (one file per bug).
- With all fixes together: 20 passed, 0 failed, 10 skipped
  (phone versions of click tests, and the known bug #3).
- Lint errors: 70 → 66 (the header fix removed 4).

---

## Docs

- Branch `docs/debug-entries-fixes`: DEBUG.md entries for all 6 fixes and a new item #35.
  Merge it **after** the fix branches.
- This report is not committed. It's only a file on your computer.

---

## Something new for you to check (#35)

- On the **menu page**, footer links did not respond in the test browser.
  On other pages they work.
- I'm not sure it happens for real people. Please try: live site → Menu → scroll down → click "Challenge" in the footer.

---

## What I did NOT do (needs you)

- **No push, no PR, no merge.** You decide.
- **No look changes, no database changes.**
- **Skipped on purpose** (they need your decision): #2 and #29 (what to show when 3D fails),
  #3 (loading screen limit), #19 (what to show when an order fails), #18 (admin categories).
- **Unit tests:** your rules say Vitest. It's not installed yet. Adding it needs your OK.

---

## Next step (when you're back)

For each fix branch: push → PR → CI ✅ → you check the preview → merge. One at a time.
