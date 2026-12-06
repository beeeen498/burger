import { test, expect, pauseTime, stepUntilLoaded, stepUntilVisible, advance } from "../helpers";

// ----- Review item #38: a guest's order tracker never moved -----
// Guests can't read the orders table, so the tracker now asks get_order_status()
// (supabase/policies/2026-12-06-guest-order-status.sql). Faked here with page.route:
// nothing reaches Supabase. Desktop only.

test.describe.configure({ timeout: 120_000 });
test.skip(({ isMobile }) => isMobile, "desktop only");

test("#38 a guest's tracker shows the order's real status", async ({ page }) => {
  await page.route(/\/rest\/v1\/orders/, (route) =>
    route.fulfill({ status: 201, json: {} }),
  );
  await page.route(/\/rest\/v1\/rpc\/get_order_status/, (route) =>
    route.fulfill({ json: "preparing" }),
  );

  // -- A guest orders one 101 for pickup --
  await pauseTime(page);
  await page.goto("/menu");
  await stepUntilLoaded(page, "Singles");
  await page
    .getByTestId("menu-card")
    .filter({ has: page.getByRole("heading", { name: "101", exact: true }) })
    .first()
    .getByRole("button", { name: "Add to Cart" })
    .click();
  await advance(page, 2000);
  await page.goto("/checkout");
  await stepUntilLoaded(page, "Pickup");
  await page.getByRole("button", { name: "Pickup", exact: true }).click();
  await page.getByPlaceholder("Email Address").fill("test@example.com");
  await page.getByRole("button", { name: "Proceed to Payment" }).click();
  await page.getByPlaceholder("Card Number").fill("4242424242424242");
  await page.getByPlaceholder("MM/YY").fill("1230");
  await page.getByPlaceholder("CVV").fill("123");
  await page.getByRole("button", { name: "Place Order — $8.99" }).click();
  await stepUntilLoaded(page, "ORDER SMASH'D! 🍔");

  // -- The tracker shows "Preparing" as the current step --
  await stepUntilVisible(
    page,
    page.locator('[aria-current="step"]').filter({ hasText: "Preparing" }),
  );
  await expect(page.locator('[aria-current="step"]')).toHaveCount(1);
});
