import type { Page, Route } from "@playwright/test";
import { test, expect, pauseTime, stepUntilLoaded, advance } from "../helpers";

// ----- Review item #19: a failed order looked successful, and a double-click saved it twice -----
// Failed before the fix, passes after it. Desktop only (not about screen size).
// Saving an order is faked with page.route: nothing reaches Supabase.

test.describe.configure({ timeout: 120_000 });
test.skip(({ isMobile }) => isMobile, "desktop only");

// -- One 101 ($8.99) in the bag, pickup checkout filled in, on the payment step --
async function goToPayment(page: Page) {
  await pauseTime(page);
  await page.goto("/menu");
  await stepUntilLoaded(page, "Singles");
  await page
    .locator('[class*="MenuCard-module"]')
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
}

test("#19 a failed order stays on checkout and says so", async ({ page }) => {
  // -- The database refuses the order --
  await page.route(/\/rest\/v1\/orders/, (route) =>
    route.fulfill({ status: 500, json: { message: "test: database refused" } }),
  );
  await goToPayment(page);

  await page.getByRole("button", { name: "Place Order — $8.99" }).click();

  // -- Still on checkout, with a clear message, and the button works again --
  // (filter: Next.js adds its own empty alert for page changes)
  await expect(
    page.getByRole("alert").filter({
      hasText: "We couldn't place your order. Nothing was charged. Please try again.",
    }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/checkout$/);
  await expect(page.getByRole("button", { name: "Place Order — $8.99" })).toBeEnabled();
});

test("#19 a double-click saves the order only once", async ({ page }) => {
  // -- Saving is slow: hold the answer until both clicks are done --
  const posts: Route[] = [];
  await page.route(/\/rest\/v1\/orders/, (route) => {
    if (route.request().method() === "POST") posts.push(route);
    else return route.fulfill({ json: { status: "received" } });
  });
  await goToPayment(page);

  await page.getByRole("button", { name: "Place Order — $8.99" }).click();
  // -- While saving, the button is locked and says so --
  const saving = page.getByRole("button", { name: "Placing order…" });
  await expect(saving).toBeDisabled();
  await saving.click({ force: true }); // a second click does nothing

  await expect.poll(() => posts.length).toBe(1);
  await page.waitForTimeout(500);
  expect(posts).toHaveLength(1);

  // -- Guests may add orders but not read them (database rules), so the save must
  //    bring its own id and not ask to read the row back (no `select=` in the address) --
  const request = posts[0].request();
  expect(new URL(request.url()).searchParams.has("select")).toBe(false);
  expect(request.postDataJSON().id).toMatch(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
  );

  // -- Let the save finish: confirmation page --
  await posts[0].fulfill({ status: 201, json: { id: "test-order-1" } });
  await stepUntilLoaded(page, "ORDER SMASH'D! 🍔");
  await expect(page).toHaveURL(/\/order-confirmation$/);
});
