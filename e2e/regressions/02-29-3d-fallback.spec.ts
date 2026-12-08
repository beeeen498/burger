import { test, expect, pauseTime, stepUntilLoaded, stepUntilVisible } from "../helpers";

// ----- Review items #2 and #29: one 3D model could blank the whole page -----
// #2: a model that fails to load took the page down (white page).
// #29: while a model was still loading, the whole page waited (showed nothing).
// #2 failed before the fix and passes after it. #29 no longer happened after the Next 16.5 /
// 3D library updates; its test stays as a guard. Desktop only (not about screen size).

test.describe.configure({ timeout: 120_000 });
test.skip(({ isMobile }) => isMobile, "desktop only");

test("#2 a 3D model that fails to load doesn't blank the page", async ({ page }) => {
  await page.route(/\.glb$/, (route) => route.abort());
  await pauseTime(page);
  await page.goto("/challenge");
  await stepUntilLoaded(page, "20 patties. Fries & a milkshake. One hour.");

  // -- The 3D box shows the fallback, the rest of the page works --
  await expect(page.getByText("Burger failed to load").first()).toBeVisible();
  await expect(page.getByRole("heading", { name: /Can You Beat/ })).toBeVisible();
});

test("#29 a 3D model still loading doesn't hide the page", async ({ page }) => {
  // -- Model downloads never finish --
  await page.route(/\.glb$/, () => {});
  await pauseTime(page);
  await page.goto("/");

  // -- The page's text shows anyway; only the 3D boxes wait --
  await stepUntilVisible(page, page.getByText("Get in touch"));
});
