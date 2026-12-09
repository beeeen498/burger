# Feature map & test checklist

Everything the site does, where it lives, and how to check it.
Use this file to:

- check by hand after a change (tick the boxes on the preview link)
- know what the Playwright tests must cover (the **Auto** line)
- find known issues (`#N` = item N in [reviews/2026-12-04-health-check.md](reviews/2026-12-04-health-check.md))

**Auto test status:** ⬜ none yet · 🟨 partly covered · ✅ covered

> Tip: to reset everything a visitor has stored, open DevTools → Application →
> Local Storage / Session Storage → clear. Many features (secret menu, cart,
> builder) remember state there.

---

## Contents

1. [Global (every page)](#1-global-every-page)
2. [Homepage](#2-homepage)
3. [Menu](#3-menu)
4. [Item detail page](#4-item-detail-page)
5. [Build a Burger](#5-build-a-burger)
6. [Cart](#6-cart)
7. [Checkout](#7-checkout)
8. [Order confirmation](#8-order-confirmation)
9. [Secret menu trail](#9-secret-menu-trail)
10. [Challenge page](#10-challenge-page)
11. [Customer account](#11-customer-account)
12. [Admin](#12-admin)
13. [Reference tables](#13-reference-tables): routes, Supabase tables, browser storage, 3D canvases, timings

---

## 1. Global (every page)

### 1.1 Loading screen
- **What:** SVG burger with a spinning ring. Shows for at least 1.5 s on first load and 0.6 s on every page change. Blocks scrolling while it's visible. Pages that load data (menu, secret menu) keep it up until they say they're ready.
- **Files:** `components/global/LoadingScreen/`, `store/useLoadingStore.ts`
- **Check:**
  - [ ] First visit: loader appears, then disappears after ~1.5 s
  - [ ] Clicking a nav link shows the loader briefly, then the new page at the top
  - [ ] `/menu`: loader stays until the menu cards appear
- **Auto:** ⬜
- **Known issues:** can spin forever if Supabase hangs (#3)

### 1.2 Sticky header
- **What:** appears after scrolling down ~100 px (or at once if the page is short). Logo glitches every 4–8 s. Desktop nav, bag icon with item count and wobble, user icon (→ `/account` if logged in, else `/account/login`), mobile hamburger. Hidden on `/admin`.
- **Files:** `components/global/StickyHeader/`, `components/global/Header/Nav/`, `components/global/Header/MobileMenu/`
- **Check:**
  - [ ] Scroll down on the homepage → header slides in
  - [ ] Bag count matches the cart
  - [ ] Not visible on `/admin`
  - [ ] Go `/admin` → `/` → no crash
- **Auto:** ⬜
- **Known issues:** crash after leaving `/admin` (#1)

### 1.3 Page header (static)
- **What:** the non-sticky header at the top of most pages: same logo glitch, nav, bag, user icon and mobile menu.
- **Files:** `components/global/Header/`
- **Check:**
  - [ ] Nav links: Home, Menu, Build a Burger, Challenge, Contact (`/#contact` scrolls to the form)
  - [ ] "🔒 Secret Menu" link appears only while the secret menu is unlocked
- **Auto:** 🟨 looks only: screenshot test `e2e/visual.spec.ts` (page header on every screenshot)

### 1.4 Mobile menu
- **What:** full-screen menu opened by the hamburger. Locks page scroll. Same links plus Secret Menu when unlocked. Closes on link click or ✕.
- **Files:** `components/global/Header/MobileMenu/`
- **Check (phone width):**
  - [ ] Opens, links work, closes, page scroll comes back
- **Auto:** ⬜

### 1.5 Flying burger + bag wobble
- **What:** after any "Add to Cart", a 🍔 flies from the button to the bag icon, then the bag wobbles.
- **Files:** `components/global/FlyingItem/`, `lib/useCartStore.ts` (`flyFrom`, `wobble`)
- **Check:**
  - [ ] Add something from the menu → emoji flies to the bag, bag wobbles
- **Auto:** ⬜

### 1.6 Toasts
- **What:** Sonner toasts, bottom-right, black/yellow/pink style. Used for "Added X to bag!", admin saves, copy confirmations.
- **Files:** `app/layout.tsx`
- **Auto:** ⬜

### 1.7 Whisper popup (secret menu, step 1)
- See [9. Secret menu trail](#9-secret-menu-trail).

### 1.8 Footer
- **What:** "SMASH'D" watermark, social icons (placeholder `#` links), opening hours (hard-coded), nav links, "Back to top", credit line with the current year. Hidden on `/admin`.
- **Files:** `components/global/Footer/`
- **Check:**
  - [ ] Back to top scrolls up smoothly
  - [ ] Every footer link opens a real page
- **Auto:** 🟨 looks only: screenshot test `e2e/visual.spec.ts` (footer on every screenshot)
- **Known issues:** "Contact" links to `/contact`, which doesn't exist (#21)

### 1.9 Dev shortcut
- **What:** **Ctrl+Shift+K** marks the hero burger and whisper as done, so the 🔒 shows on `/menu` straight away. For testing only, but it ships to production.
- **Files:** `components/global/DevShortcut/`
- **Auto:** ✅ used by the secret menu test in `e2e/flows.spec.ts`: if it breaks, that test fails
- **Known issues:** #28

### 1.10 Background shapes
- **What:** 60 floating 2D shapes (circles, stars, squiggles…) drawn on a canvas. Used on homepage, checkout, order confirmation.
- **Files:** `components/global/BackgroundCanvas/`
- **Auto:** ⬜ (random every load: hidden in screenshots by `e2e/screenshot.css`)

---

## 2. Homepage (`/`)

### 2.1 Hero
- **What:** big 3D burger (floats and spins), CRT overlay, scrolling ingredient marquee, scroll-down arrow (hides after scrolling). Size adapts below 1200 px and 850 px. Wrapped in an error boundary ("Burger failed to load").
- **Files:** `components/homepage/Hero/`
- **Data:** `/3d-models-lowpoly/burger.glb` (extra meshes like donut and waffle buns are hidden)
- **Check:**
  - [ ] Burger appears, floats, spins
  - [ ] Marquee scrolls
  - [ ] Arrow disappears after scrolling
- **Auto:** 🟨 looks only: screenshot test `e2e/visual.spec.ts` (3D covered (masked))
- **Known issues:** preloads a missing `burger1.glb` (#9)

### 2.2 Hero burger clicks (secret menu, step 2)
- See [9. Secret menu trail](#9-secret-menu-trail).

### 2.3 Featured items: "THE LINEUP"
- **What:** 3 cards with 3D burgers (nuggets meal, 202, 404 meal; the meals also show fries and a milkshake). Cards fade up on scroll (GSAP) and tilt toward the mouse. Each links to its item page. "View the lineup" → `/menu`.
- **Files:** `components/homepage/FeaturedItems/`
- **Data:** hard-coded in the component (not from Supabase); slugs must exist in `menu_items`
- **Check:**
  - [ ] Cards animate in when scrolled to
  - [ ] Each card opens a real item page (not "Item Not Found")
- **Auto:** 🟨 looks only: screenshot test `e2e/visual.spec.ts` (3D covered; cards after fade-in)

### 2.4 Challenge teaser
- **What:** 3D 20-patty tower with fries and a milkshake. When the section is 40% visible, the camera slides down the tower, pauses, then shoots back up, on a loop. Camera distance adapts at 600/750/900/1250 px. "See the challenge" → `/challenge`.
- **Files:** `components/homepage/BurgerChallengeTeaser/`
- **Check:**
  - [ ] Scroll to it → camera animation plays; scroll away → stops
  - [ ] Phone width: whole tower still framed
- **Auto:** 🟨 looks only: screenshot test `e2e/visual.spec.ts` (3D covered)

### 2.5 Contact form
- **What:** name, email, message, checked with zod (friendly error messages). Saves to Supabase `contact_submissions`. On success the form slides out and a success card slides in.
  - With `/?from=challenge#contact` (from the challenge page): message is pre-filled and a "I've read the challenge rules" checkbox is required.
- **Files:** `components/homepage/Contact/`
- **Data:** table `contact_submissions`
- **Check:**
  - [ ] Empty submit → three error messages
  - [ ] Bad email → email error
  - [ ] Valid submit → success card
  - [ ] From the challenge button → message pre-filled, checkbox required
- **Auto:** 🟨 looks only: screenshot test `e2e/visual.spec.ts` (empty form only; sending ⬜ (mock the Supabase insert))
- **Known issues:** a failed save just returns to the form with no message (#20)

---

## 3. Menu (`/menu`)

### 3.1 Menu list
- **What:** loads all `menu_items`, groups them into Singles, Meal Items, Breakfast, Extras, Sauces, Desserts (A–Z in each). Big cards for singles/meals/breakfast, small cards for extras/sauces/desserts. Empty categories are hidden.
- **Files:** `components/menu/MenuPage/`
- **Data:** table `menu_items`
- **Opening hours:** items with `available_from`/`available_until` (breakfast 07:00–11:00) always stay
  listed; outside their hours the card is greyed out (see 3.3). Checked against the visitor's own
  clock, once when the menu loads (`lib/menuHours.ts`).
- **Check:**
  - [ ] All categories with items appear
  - [ ] Supabase down → "Error: …" message (not a blank page)
- **Auto:** 🟨 looks only: screenshot test `e2e/visual.spec.ts`
- **Known issues:** #3, #10

### 3.2 Category filters + scrollspy
- **What:** filter buttons jump to a category. While scrolling, the active button follows the section in view, and the URL updates to `?category=…`.
- **Files:** `components/menu/MenuFilters/`
- **Check:**
  - [ ] Click "Sauces" → scrolls there, button active
  - [ ] Scroll manually → active button changes
- **Auto:** ⬜

### 3.3 Menu card (big)
- **What:** badge (Sold Out / "Available 07:00–11:00" outside opening hours / Chef's Pick / Most Popular / New / Vegan / Vegetarian, by priority), 3D model (burger stack or GLB) that only loads when the card is near the screen, name, description, price × quantity, −/+ quantity, Add to Cart. Clicking the card opens the item page (singles and meals only, not when sold out).
- **Files:** `components/menu/MenuCard/`
- **Check:**
  - [ ] 3D loads as you scroll; no "too many WebGL contexts" crash after scrolling the whole menu
  - [ ] Quantity 3 → Add to Cart → cart shows 3
  - [ ] Sold-out item: badge shown, card doesn't open
  - [ ] Breakfast after 11:00: greyed out, "Available 07:00–11:00", buttons disabled (also by keyboard)
- **Auto:** 🟨 opening hours: `e2e/menu-hours.spec.ts`; looks: screenshot test `e2e/visual.spec.ts`

### 3.4 Small card
- **What:** extras/sauces/desserts: 3D GLB, name, price, quantity, Add to Cart.
- **Files:** `components/menu/SmallCard/`
- **Auto:** 🟨 looks only: screenshot test `e2e/visual.spec.ts`
- **Known issues:** tilt condition always true (#23)

### 3.5 Burger of the Day
- **What:** featured card set by admin: either an existing menu item or a custom build. Optional discount price (old price crossed out). Countdown to midnight. Max 1 per cart ("already in your bag!" toast). Updates live when admin changes it.
- **Files:** `components/menu/BurgerOfTheDay/`
- **Data:** `restaurant_settings.burger_of_the_day_*`, `menu_items`
- **Check:**
  - [ ] Admin picks an item → menu shows it (live)
  - [ ] Add twice → second time shows the "already in your bag" toast
- **Auto:** 🟨 looks only: screenshot test `e2e/visual.spec.ts` (countdown covered)
- **Known issues:** #25 (custom build price is $0, end-time setting not used)

### 3.6 Kitchen status banner
- **What:** "Kitchen is open" / "closing soon" (last hour) / "closed, orders delivered tomorrow". Uses opening hours plus admin's manual close. Updates live and every minute.
- **Files:** `components/menu/KitchenStatus/`
- **Data:** `restaurant_settings.opening_time`, `closing_time`, `is_manually_closed`
- **Check:**
  - [ ] Admin → Settings → Close Kitchen → menu banner turns "closed" without reload
- **Auto:** 🟨 looks only: screenshot test `e2e/visual.spec.ts` (open state only (clock fixed to Wed 13:00 UTC))

### 3.7 Calorie filter
- **What:** floating scale button opens a dual slider (steps of 10 cal) between the lowest and highest calories on the menu. Hides cards outside the range (items without calories always stay). Reset button. Click outside to close.
- **Files:** `components/menu/CalorieFilter/`
- **Check:**
  - [ ] Narrow the range → cards and empty categories disappear
  - [ ] Reset → all back
- **Auto:** ⬜

### 3.8 Surprise Me wheel
- **What:** "Surprise Me 🎲" opens a spinning wheel of all non-sold-out singles and meals. Spins 4.5 s (with phone vibration), then shows the winner in 3D with price, "View Item" and "Spin Again". Can't close while spinning.
- **Files:** `components/menu/SurpriseModal/`
- **Check:**
  - [ ] Spin → result → View Item opens that item
- **Auto:** ⬜ (random: control `Math.random` in the test)

### 3.9 Secret lock + secret menu banner
- See [9. Secret menu trail](#9-secret-menu-trail).

---

## 4. Item detail page (`/menu/[slug]`)

- **What:** sticky 3D burger on the left with an ingredient summary. On the right: name, description, side picker (Fries / Onion Rings / Nuggets) and shake picker (Vanilla / Chocolate / Strawberry) for meals, then a toppings list. You can add extras, but not go below the item's default amounts; extras raise the price. Nutrition panel, price, Add to Cart. Pop sounds and vibration on add/remove.
- **Files:** `components/menu/ItemDetailPage/`, `components/global/IngredientCard/`, `IngredientSummary/`, `NutritionPanel/`, `components/global/data/builderData.ts`
- **Data:** `menu_items` (by `slug`)
- **Check:**
  - [ ] Unknown slug → "Item Not Found" + Back to Menu
  - [ ] Add cheese → price goes up, 3D updates, nutrition updates
  - [ ] Can't remove below the default (card shakes)
  - [ ] Meal: switch side/shake → 3D side model changes
  - [ ] Add to Cart → cart line shows the chosen sides
- **Auto:** 🟨 looks only: screenshot test `e2e/visual.spec.ts` (`/menu/202`; 3D covered)
- **Known issues:** cart merges customized and plain versions of the same item (#22)

---

## 5. Build a Burger (`/build`)

- **What:** build your own burger with live 3D.
  - **Tabs:** Bun, Protein, Toppings, Sauce (with counts)
  - **Bun/Sauce:** pick one. **Protein/Toppings:** −/+ up to a max; card shakes at max or 0
  - **Price** starts at $5.99 plus extras. **Nutrition** updates live
  - **Surprise badge** (⭐): random burger, jumps to the first tab with something in it
  - **Reset badge:** back to 1 patty on a regular bun
  - **Share:** copies a link like `/build?pattyCount=2&cheeseCount=1…`; opening it loads that burger
  - **Saved:** the current build is kept in localStorage (`burgerBuilder`) between visits
  - **Add to Cart:** asks for a name (optional, max 30 chars; Skip = "Custom Burger"); every build is a separate cart line
  - Pop sounds (`/sounds/pop-add.mp3`, `pop-remove.mp3`) + vibration
- **Files:** `components/burgerBuilder/`, `components/global/data/builderData.ts`, `lib/burgerUtils.ts`
- **Check:**
  - [ ] Add 3 patties → 3D stack grows, price +$5.00
  - [ ] Refresh → same burger is still there
  - [ ] Share link in a new tab → same burger
  - [ ] Surprise → random burger, valid tab selected
  - [ ] Name it → cart shows the name
- **Auto:** 🟨 looks only: screenshot test `e2e/visual.spec.ts` (default burger only; unit tests for `calculatePrice` / `calculateNutrition` still ⬜)
- **Known issues:** share links aren't validated, so limits can be skipped (#24)

---

## 6. Cart (drawer)

- **What:** opens from the bag icon. Lines with name, side items, line price, −/+ (fixed at 1 for Burger of the Day), Remove. Empty state: sad burger drawing. Free-delivery bar (free from $30). Total, "Proceed to Checkout", "Clear Cart" with a confirm step. Locks page scroll. Saved in localStorage (`smashd-cart`).
- **Files:** `components/global/CartDrawer/`, `lib/useCartStore.ts`
- **Check:**
  - [ ] Empty → sad burger
  - [ ] Add items → total right, delivery bar fills
  - [ ] − to 0 removes the line
  - [ ] Clear Cart → confirm → empty
  - [ ] Refresh → cart still there
- **Auto:** 🟨 click-through `e2e/flows.spec.ts` (add, +, refresh, clear; desktop). Not yet: − to 0, Remove, delivery bar. Unit tests for `addItem` / `updateQuantity` still ⬜
- **Known issues:** #22, #34 (stays open after Proceed to Checkout)

---

## 7. Checkout (`/checkout`)

- **What:**
  - Empty bag → "Nothing to Checkout" + Back to Menu
  - Order summary + subtotal
  - **Delivery / Pickup** toggle. Delivery needs name, street, city, phone (digits only). Both need a valid email
  - Special requests (max 200 chars, counter)
  - **Tip:** 10 / 15 / 20% or a custom amount
  - **Promo code:** checked against `restaurant_settings.promo_code` → "% off applied!" or an error
  - **Totals:** subtotal − discount + delivery ($5, free from $30, none for pickup) + tip
  - "Proceed to Payment" → payment section: Google Pay / Apple Pay / PayPal buttons are demo alerts; card form auto-formats the number (shows Visa/Mastercard/Amex), MM/YY, 3-digit CVV
  - **Availability:** when the page opens and again on Place Order, menu items in the bag (Burger of the Day too) are checked in the database: sold out or outside opening hours → "Sold out" / "Not available now (07:00–11:00)" + Remove, and Place Order stays disabled. If the check fails (8 s limit), the order is not blocked
  - **Place Order:** saves to Supabase `orders` (with `user_id` if logged in), stores the order in sessionStorage, goes to `/order-confirmation`
- **Files:** `components/checkout/CheckoutPage.tsx`, `lib/useOrderStore.ts`, `lib/cartAvailability.ts`
- **Data:** `orders`, `restaurant_settings` (promo), `menu_items` (availability)
- **Check:**
  - [ ] Empty fields → friendly errors
  - [ ] Pickup → address fields hidden, no delivery fee
  - [ ] Promo valid/invalid
  - [ ] Card "4…" → "Visa" label
  - [ ] Place order → confirmation page; order appears in Admin → Orders
  - [ ] Coffee in the bag after 11:00 → "Not available now", Remove, then Place Order works
- **Auto:** 🟨 screenshot (empty checkout) + click-through `e2e/flows.spec.ts` (pickup, promo, card, Place Order with the save faked; desktop); availability `e2e/checkout-availability.spec.ts`. Not yet: delivery, tips, wrong promo, form errors
- **Known issues:** failed save still goes to confirmation; double-click can create 2 orders (#19)

---

## 8. Order confirmation (`/order-confirmation`)

- **What:** receipt-style card: order number, date/time, items, totals, delivery/pickup info, estimate (30–45 min delivery / 15–20 pickup), checkout speed. Confetti. Live **status stepper** (Received → Preparing → Ready → Delivered) that updates when admin advances the order (Supabase Realtime). "Track Order" = demo toast. Referral code `SMASH-20` with copy. Clears the cart. With no order in sessionStorage → redirects to `/menu`.
- **Files:** `components/order-confirmation/`, `components/order/OrderStepper/`
- **Check:**
  - [ ] Opening the URL directly → redirected to `/menu`
  - [ ] After ordering: cart is empty
  - [ ] Admin moves the order to "Preparing" → stepper updates without reload
- **Auto:** 🟨 click-through `e2e/flows.spec.ts` (shown after an order, cart emptied). Not yet: redirect without an order, live status

---

## 9. Secret menu trail

A hidden story across several pages. All progress is stored in localStorage.

| Step | Where | What happens | Key |
|------|-------|--------------|-----|
| 1. Whisper | `/menu` or `/build`, after **30 s** | Popup: "Yes 🤫" shows the hint ("click the burger on the homepage"). "Maybe later" comes back after 5 min, max 2 times | `secretMenu_whisperDone`, `secretMenu_dismissCount` |
| 2. Click the burger | Homepage hero | Clicks 1–4: burger pulses, wobbles, spins faster. Click 5: fast spin + float up. 3 s later the code appears as a ransom note (random fonts/colours) with a copy button and a hint about the 🔒 | `secretMenu_burgerClicked` |
| 3. Lock | `/menu`, 2 s after load | 🔒 button → code input. Wrong code → shake. Right code (any case) → "Secret menu unlocked — tap to enter!" | `secretMenu_unlocked`, `secretMenu_unlockedAt` |
| 4. Access | Nav + menu banner | "🔒 Secret Menu" link in the nav, mobile menu, and a banner on `/menu` | — |
| 5. Secret menu page | `/secret-menu` | Matrix-style word rain, countdown, 5 secret burgers in 3D with themed cards (classified, VHS, receipt, kaiju, shattered), quantity + Add to Cart | — |
| 6. Expiry | after **4 hours** | Glitch → fade → message → back to `/menu`. All secret-menu keys are cleared, so the trail can start again | — |

- **Files:** `components/global/WhisperPopup/`, `components/homepage/Hero/` (+ `CodeReveal/`), `components/menu/SecretLock/`, `components/menu/SecretMenuBanner/`, `components/secret-menu/*`, `lib/secretMenuUtils.ts`
- **Data:** code from `restaurant_settings.secret_menu_password` (set in Admin → Settings). Empty = trail can't be finished
- **Shortcut for testing:** Ctrl+Shift+K skips steps 1–2
- **Check:**
  - [ ] Full trail once, from a clean localStorage
  - [ ] Visiting `/secret-menu` without access → redirected to `/menu`
  - [ ] Expiry: set `secretMenu_unlockedAt` to 4 h ago → expiry sequence plays
  - [ ] Secret burger → cart → checkout works
- **Auto:** 🟨 click-through `e2e/flows.spec.ts` (no access → `/menu`; Ctrl+Shift+K, wrong code, right code, secret page, nav link). Not yet: steps 1–2 for real, expiry
- **Known issues:** README says 24 h, code says 4 h; admin text says "auto-expires at midnight", but the app never reads `password_updated_at` (#25)

---

## 10. Challenge page (`/challenge`)

- **What:** headline "Can You Beat…", "I'm Ready. Let's Talk." → contact form with the challenge message. **Record card** (record holder initials, time to beat, "record standing for N days") from Supabase, updates live, hidden if there's no record holder. **Stats**: three count-up circles (2,847 attempts, 10,000 kg, 20,000 cal; hard-coded) that start when scrolled into view. Fine print. 3D 20-patty tower gently swaying with clouds.
- **Files:** `components/challenge/*`
- **Data:** table `challenge` (`record_holder_name`, `time_to_beat_seconds`, `created_at`)
- **Check:**
  - [ ] Record card shows; admin changes the holder → updates live
  - [ ] Stats count up once when visible
  - [ ] CTA → homepage contact form, pre-filled, checkbox required
- **Auto:** 🟨 looks only: screenshot test `e2e/visual.spec.ts` (3D covered; after count-ups)
- **Known issues:** admin's patty count, total attempts and hall of fame are saved but never shown on the site (#26); clouds rebuild GPU objects every render (#27)

---

## 11. Customer account

### 11.1 Login / signup (`/account/login`)
- **What:** Sign In / Sign Up tabs. Signup needs a name (saved as `full_name`), password at least 6 chars. Success → toast → `/account`.
- **Files:** `components/account/AccountLogin/`
- **Auto:** ⬜ (mock Supabase Auth)

### 11.2 Account page (`/account`)
- **What:** "Hi, name", order history (number, date, status, items, method, total), Log Out. Not logged in → `/account/login`.
  Status updates live (Supabase Realtime, only this user's orders). Orders not loaded (error, or no answer in 8 s) → error message.
- **Files:** `components/account/AccountPage/`
- **Data:** `orders` where `user_id` = current user; Realtime `UPDATE` on `orders` filtered by `user_id`
- **Check:**
  - [ ] Logged in, place an order → it appears here
  - [ ] Admin moves the order on → the status here changes without a refresh
- **Auto:** 🟨 `e2e/account-live-status.spec.ts` (live status, error, 8 s limit; login and Realtime faked)

---

## 12. Admin (`/admin`)

Protected by `proxy.ts`: no session → `/admin/login`. Own layout: sidebar (Dashboard, Orders, Menu, Challenge, Settings), greeting by time of day with a live count of new orders, Log Out.
Known issues for the whole section: any logged-in user gets in (#4); saves show "Updated!" even when Supabase refuses (#20).

### 12.1 Login (`/admin/login`)
- Email + password → `/admin`. **Files:** `components/admin/AdminLogin/`

### 12.2 Dashboard (`/admin`)
- **What:** today's order count, pending count, revenue, busy level (😴 → 🚨), orders-per-hour bar chart (Recharts), quick links, last 5 orders. Updates live.
- **Files:** `components/admin/AdminDashboard/`

### 12.3 Orders (`/admin/orders`)
- **What:** all orders, newest first, live. Status, customer, email, phone, address, items with ingredients and sides, total. "Move to <next status> →" and Cancel/Remove (deletes the row).
- **Files:** `components/admin/AdminOrders/`
- **Check:**
  - [ ] Place an order on the site → appears here without reload
  - [ ] Advance → customer's stepper updates

### 12.4 Menu (`/admin/menu`)
- **What:** table of all items. Click a price to edit it (Enter/blur saves, Esc cancels). Toggles: Sold Out, Chef's Pick (only one at a time), New, Trending. Burger of the Day picker + optional discount price. "+ Add Item" / click a name → **drawer**: name (auto slug), description, category, price, calories, bun, sauce, ingredient counts, meal toggle + meal price + sides, badges, available, sold out, delete.
- **Files:** `components/admin/AdminMenu/`, `components/admin/MenuDrawer/`
- **Check:**
  - [ ] Toggle Sold Out → menu card shows "Sold Out"
  - [ ] Add a new item → it appears on `/menu`
- **Known issues:** the drawer's categories (`burgers`, `specials`, `sides`) don't match the menu's (`single`, `meal`, `extras`…), so new items never show on the menu (#18)

### 12.5 Challenge (`/admin/challenge`)
- **What:** record holder, patty count, time to beat (min + sec), total attempts, hall of fame list (add/remove, then Save).
- **Files:** `components/admin/AdminChallenge/`

### 12.6 Settings (`/admin/settings`)
- **What:** open/close kitchen, opening hours, secret menu password, promo code + discount % (0–100).
- **Files:** `components/admin/AdminSettings/`

---

## 13. Reference tables

### Routes

| Route | Page | Needs Supabase | 3D |
|-------|------|:--:|:--:|
| `/` | Homepage | ✓ (code, contact) | ✓ ×5 (hero, 3 featured, teaser) |
| `/menu` | Menu | ✓ | ✓ per card |
| `/menu/[slug]` | Item detail | ✓ | ✓ |
| `/build` | Builder | — | ✓ |
| `/checkout` | Checkout | ✓ | — |
| `/order-confirmation` | Confirmation | ✓ (stepper) | — |
| `/secret-menu` | Secret menu | — | ✓ ×5 |
| `/challenge` | Challenge | ✓ | ✓ |
| `/account`, `/account/login` | Customer | ✓ | — |
| `/admin/*` | Admin | ✓ | — |

### Supabase tables

| Table | Read by | Written by | Realtime |
|-------|---------|------------|:--:|
| `menu_items` | menu, item page, BOTD, admin | admin menu | — |
| `restaurant_settings` | kitchen status, BOTD, secret code, promo, admin | admin settings/menu | ✓ |
| `orders` | stepper, account, admin | checkout, admin | ✓ |
| `challenge` | record card, admin | admin challenge | ✓ |
| `contact_submissions` | — | contact form | — |

### Browser storage

| Key | Where | Holds |
|-----|-------|-------|
| `smashd-cart` | localStorage | cart items |
| `smashd-order` | sessionStorage | last order (for the confirmation page) |
| `burgerBuilder` | localStorage | current custom build |
| `secretMenu_whisperDone` | localStorage | whisper answered "Yes" |
| `secretMenu_dismissCount` | localStorage | "Maybe later" count (max 2) |
| `secretMenu_burgerClicked` | localStorage | hero burger clicked 5× |
| `secretMenu_unlocked` / `secretMenu_unlockedAt` | localStorage | access + start time (4 h) |

### 3D canvases and models

| Component | Models | Error boundary |
|-----------|--------|:--:|
| Hero | `burger.glb` | ✓ |
| BurgerCanvas (featured, menu, BOTD, item, builder, secret, surprise) | `burger.glb` + side GLBs | ✗ (#2) |
| SimpleModelCanvas (sauces, desserts, drinks…) | `model_path` from `menu_items` | ✗ (#2) |
| BurgerChallengeTeaser | `burger.glb`, fries, vanilla shake | ✗ (#2) |
| ChallengeBurgerScene | `burger.glb` | ✗ (#2) |
| SecretBurgerCanvas | `burger.glb` | ✗ (#2) |

All burgers (any bun, patty, topping) are meshes inside one file. The site loads the simplified copy
`public/3d-models-lowpoly/burger.glb`; the original stays in `public/3d-models/` (see ADR 0002).
`lib/modelPaths.ts` decides which folder each model loads from; menu cards' database paths
(`model_path`) go through `resolveModelPath` too. `.vercelignore` keeps the replaced originals
off Vercel, so a page asking for one gets a 404 there (`e2e/regressions/lowpoly-models-only.spec.ts`).
Mesh names matter: renaming one in Blender breaks the stacking in `lib/burgerUtils.ts`.

### Timings worth knowing (for tests)

| What | Time |
|------|------|
| Loading screen min (first / page change) | 1.5 s / 0.6 s |
| Whisper popup / retry | 30 s / 5 min |
| Hero code reveal after 5th click | 3 s |
| Lock icon on `/menu` | 2 s |
| Secret menu access | 4 h |
| Surprise wheel spin | 4.5 s |
| Kitchen status refresh | 60 s |
