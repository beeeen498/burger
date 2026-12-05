import { test, expect, pauseTime, stepUntilLoaded } from "../helpers";

// ----- Review item #34: the bag stayed open on the checkout page -----
// Failed before the fix, passes after it. Desktop only (not about screen size).

test.describe.configure({ timeout: 120_000 });
test.skip(({ isMobile }) => isMobile, "desktop only");

test("#34 bag closes after Proceed to Checkout", async ({ page }) => {
  await pauseTime(page);
  await page.goto("/menu");
  await stepUntilLoaded(page, "Singles");

  // -- One 101 in the bag, open the bag --
  await page
    .locator('[class*="MenuCard-module"]')
    .filter({ has: page.getByRole("heading", { name: "101", exact: true }) })
    .first()
    .getByRole("button", { name: "Add to Cart" })
    .click();
  await page
    .getByRole("main")
    .getByRole("button", { name: "Open cart" })
    .click();
  const drawer = page.locator(
    '[class*="CartDrawer-module"][class*="__drawer"]',
  );
  await expect(drawer).toBeVisible();

  // -- Go to checkout: the bag is gone and the page can scroll --
  await drawer.getByRole("link", { name: "Proceed to Checkout" }).click();
  await stepUntilLoaded(page, "Pickup");
  await expect(page).toHaveURL(/\/checkout$/);
  await expect(drawer).toHaveCount(0);
  expect(await page.evaluate(() => document.body.style.overflow)).not.toBe(
    "hidden",
  );
});
