import { test, expect, pauseTime, stepUntilLoaded } from "../helpers";

// ----- Review item #1: leaving /admin crashed the whole site -----
// Failed before the fix, passes after it. Desktop only (not about screen size).

test.describe.configure({ timeout: 120_000 });
test.skip(({ isMobile }) => isMobile, "desktop only");

test("#1 header doesn't crash when leaving /admin", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));

  await pauseTime(page);
  await page.goto("/admin/login");
  await stepUntilLoaded(page, "Admin Login");

  // -- Change page inside the app (like clicking a link), so the header stays mounted --
  await page.evaluate(() =>
    (
      window as unknown as { next: { router: { push(url: string): void } } }
    ).next.router.push("/"),
  );
  await stepUntilLoaded(page, "Get in touch");

  expect(errors).toEqual([]);
});
