import { test, expect, pauseTime, stepUntilLoaded } from "../helpers";

// ----- Review item #9: the homepage asked for a 3D model that doesn't exist -----
// Failed before the fix, passes after it. Desktop only (not about screen size).

test.describe.configure({ timeout: 120_000 });
test.skip(({ isMobile }) => isMobile, "desktop only");

test("#9 homepage only asks for 3D models that exist", async ({ page }) => {
  const missing: string[] = [];
  page.on("response", (res) => {
    if (res.url().endsWith(".glb") && res.status() >= 400) missing.push(new URL(res.url()).pathname);
  });

  await pauseTime(page);
  await page.goto("/");
  await stepUntilLoaded(page, "Get in touch");

  expect(missing).toEqual([]);
});
