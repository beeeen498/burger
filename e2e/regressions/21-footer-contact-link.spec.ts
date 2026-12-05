import { test, expect, pauseTime, stepUntilLoaded } from "../helpers";

// ----- Review item #21: the footer "Contact" link went to a 404 page -----
// Failed before the fix, passes after it. Desktop only (not about screen size).

test.describe.configure({ timeout: 120_000 });
test.skip(({ isMobile }) => isMobile, "desktop only");

test("#21 footer Contact goes to the homepage contact form", async ({ page }) => {
  await pauseTime(page);
  await page.goto("/challenge");
  await stepUntilLoaded(page, "Current record holder");

  await page.getByRole("contentinfo").getByRole("link", { name: "Contact", exact: true }).click();
  await stepUntilLoaded(page, "Get in touch");
  await expect(page).toHaveURL(/\/#contact$/);
});
