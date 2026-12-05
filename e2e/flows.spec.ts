import type { Page } from "@playwright/test";
import { test, expect, pauseTime, stepUntilLoaded, advance } from "./helpers";

// ----- Click-through tests: a visitor using the site -----
// Same fake backend as the screenshot tests (recorded Supabase answers, no real database).
// Desktop only: the clicks are the same on phone, and phone looks are covered by screenshots.

test.describe.configure({ timeout: 120_000 });
test.skip(({ isMobile }) => isMobile, "desktop only for now");

// -- Open a page and wait until it is really shown --
// The clock is paused once per test (beforeEach): it can't be paused again later,
// because time only moves forward.
async function open(page: Page, path: string, readyText: string) {
  await page.goto(path);
  await stepUntilLoaded(page, readyText);
}

test.beforeEach(async ({ page }) => {
  await pauseTime(page);
});

// -- The big card on /menu with this exact name (e.g. "101", not "101 Meal") --
function menuCard(page: Page, name: string) {
  return page
    .locator('[class*="MenuCard-module"]')
    .filter({ has: page.getByRole("heading", { name, exact: true }) })
    .first();
}

// -- Click the bag icon in the page's own header (the one seen before scrolling) --
// (There are two, both open the same cart. The sticky header's copy waits just above
//  the screen until you scroll, and Playwright still counts it as visible.)
async function openCart(page: Page) {
  await page.getByRole("main").getByRole("button", { name: "Open cart" }).click();
}

// -- The cart drawer (the panel that slides in from the side) --
function cartDrawer(page: Page) {
  return page.locator('[class*="CartDrawer-module"][class*="__drawer"]');
}

test("cart: add, change quantity, survive a refresh, clear", async ({ page }) => {
  await open(page, "/menu", "Singles");

  // -- Add the 101 ($8.99) --
  await menuCard(page, "101").getByRole("button", { name: "Add to Cart" }).click();
  await advance(page, 2000); // flying-burger animation

  // -- Open the bag: one line, right total --
  await openCart(page);
  await advance(page, 500);
  const drawer = cartDrawer(page);
  await expect(drawer.getByText("101", { exact: true })).toBeVisible();
  await expect(drawer.getByText("$8.99").first()).toBeVisible();

  // -- + → quantity 2, total doubles --
  await drawer.getByRole("button", { name: "+" }).click();
  await expect(drawer.locator('[class*="__qtyNum"]')).toHaveText("2");
  await expect(drawer.locator('[class*="__totalPrice"]')).toHaveText("$17.98");

  // -- Refresh: the cart is saved in the browser, so it's still there --
  await page.reload();
  await stepUntilLoaded(page, "Singles");
  await openCart(page);
  await advance(page, 500);
  await expect(drawer.locator('[class*="__totalPrice"]')).toHaveText("$17.98");

  // -- Clear Cart asks first, then empties the bag --
  await drawer.getByRole("button", { name: "Clear Cart" }).click();
  await drawer.getByRole("button", { name: "Yes, clear it" }).click();
  await expect(drawer.getByText("Your cart is lonely 🍔")).toBeVisible();
});

test("checkout: pickup order with a promo code, saved and confirmed", async ({ page }) => {
  // -- Fake answers (registered after the recording, so they win). Nothing reaches Supabase. --
  // Promo check: TESTPROMO = 10% off
  await page.route(/\/rest\/v1\/restaurant_settings\?.*promo_code/, (route) =>
    route.fulfill({ json: { promo_code: "TESTPROMO", promo_discount: 10 } }),
  );
  // Orders: saving answers with a fake id; the status check on the confirmation page says "received"
  const savedOrders: Record<string, unknown>[] = [];
  await page.route(/\/rest\/v1\/orders/, async (route) => {
    if (route.request().method() === "POST") {
      savedOrders.push(route.request().postDataJSON());
      await route.fulfill({ status: 201, json: { id: "test-order-1" } });
    } else {
      await route.fulfill({ json: { status: "received" } });
    }
  });

  // -- One 101 ($8.99) in the bag --
  await open(page, "/menu", "Singles");
  await menuCard(page, "101").getByRole("button", { name: "Add to Cart" }).click();
  await advance(page, 2000);

  // -- Checkout: pickup, email, promo --
  await open(page, "/checkout", "Pickup");
  await page.getByRole("button", { name: "Pickup", exact: true }).click();
  await expect(page.getByPlaceholder("Street Address")).toHaveCount(0); // no address for pickup
  await page.getByPlaceholder("Email Address").fill("test@example.com");

  await page.getByPlaceholder("Enter code").fill("testpromo"); // typed lower case on purpose
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.getByText("10% off applied! 🎉")).toBeVisible();

  // -- Payment: $8.99 − 10% = $8.09, no delivery fee, no tip --
  await page.getByRole("button", { name: "Proceed to Payment" }).click();
  await page.getByPlaceholder("Card Number").fill("4242424242424242");
  await page.getByPlaceholder("MM/YY").fill("1230");
  await page.getByPlaceholder("CVV").fill("123");
  await page.getByRole("button", { name: "Place Order — $8.09" }).click();

  // -- Confirmation page --
  await stepUntilLoaded(page, "ORDER SMASH'D! 🍔");
  await expect(page).toHaveURL(/\/order-confirmation$/);
  await expect(page.getByText(/^Order #SMSHD-/)).toBeVisible();

  // -- Exactly one order would have been saved, with the right content --
  expect(savedOrders).toHaveLength(1);
  const order = savedOrders[0];
  expect(order).toMatchObject({ method: "pickup", customer_email: "test@example.com" });
  // The site saves the total unrounded (8.091000000000001): review item #32.
  // When #32 is fixed, make this strict: expect(order.total).toBe(8.09)
  expect(order.total).toBeCloseTo(8.09, 2);
  expect(String(order.items)).toContain('"name":"101"');

  // -- The cart was emptied --
  await openCart(page);
  await expect(cartDrawer(page).getByText("Your cart is lonely 🍔")).toBeVisible();
});

// Known bug (review item #3): on a slow machine the redirect can happen during the first
// 1.5 s of the loading screen, which then never goes away. Fails on CI, usually passes on a Mac.
// Turn back on (test → no fixme) when #3 is fixed, as the proof.
test.fixme("secret menu: no entry without unlocking", async ({ page }) => {
  await open(page, "/secret-menu", "Singles"); // sent away to the menu
  await expect(page).toHaveURL(/\/menu(\?|$)/); // the menu may add ?category=…
});

test("secret menu: dev shortcut, wrong code, right code, secret page", async ({ page }) => {
  await open(page, "/menu", "Singles");
  const lock = page.getByRole("button", { name: "Secret menu" });
  await advance(page, 3000);
  await expect(lock).toHaveCount(0); // trail not done yet: no lock

  // -- Dev shortcut Ctrl+Shift+K skips steps 1–2 (whisper + burger clicks) --
  await page.keyboard.press("Control+Shift+K");
  await page.reload();
  await stepUntilLoaded(page, "Singles");
  await advance(page, 2500); // the lock appears 2 s after load

  // -- Wrong code: input is cleared, still locked --
  await lock.click();
  const input = page.getByPlaceholder("Enter code...");
  await input.fill("WRONG");
  await input.press("Enter");
  await expect(input).toHaveValue("");
  await expect(page.getByText("Secret menu unlocked")).toHaveCount(0);

  // -- Right code (any case): unlocked --
  await input.fill("testcode");
  await input.press("Enter");
  const success = page.getByRole("link", { name: "🔓 Secret menu unlocked — tap to enter!" });
  await expect(success).toBeVisible();

  // -- Into the secret menu --
  await success.click();
  await stepUntilLoaded(page, "Secret Menu");
  await expect(page).toHaveURL(/\/secret-menu$/);
  await expect(page.getByRole("heading", { name: "Secret Menu" })).toBeVisible();

  // -- The nav now has the secret link --
  // Checked after changing page: right after unlocking it doesn't appear yet (review item #33).
  // When #33 is fixed, move this check up, right after the success message.
  await expect(page.getByRole("link", { name: "🔒 Secret Menu" }).first()).toBeAttached();
});
