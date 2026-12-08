import { test, expect, pauseTime, advance, stepUntilVisible } from "../helpers";

// ----- Review item #3: the menu could stay on the loading screen forever -----
// If the menu request hangs (slow or paused Supabase), the visitor now gets a message and
// a Try again button. Failed before the fix, passes after it. Desktop only.

test.describe.configure({ timeout: 120_000 });
test.skip(({ isMobile }) => isMobile, "desktop only");

test("#3 a menu that never loads shows a message, not an endless loader", async ({ page }) => {
  // -- The menu request never answers --
  await page.route(/\/rest\/v1\/menu_items\?select=\*&order=/, () => {});
  await pauseTime(page);
  await page.goto("/menu");

  // -- After the time limit (8 s): message + Try again, no loader --
  await advance(page, 9000);
  const message = page
    .getByRole("alert")
    .filter({ hasText: "We couldn't load the menu. Please try again." });
  await stepUntilVisible(page, message);
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
  await expect(page.getByTestId("loading-screen")).toHaveCount(0);
});
