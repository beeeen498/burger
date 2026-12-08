import type { Page } from "@playwright/test";
import { test, expect, pauseTime, stepUntilLoaded, advance } from "./helpers";

// ----- Sticky header: slides in only once the page's main header is off screen -----
// Before, it appeared after 99 px of scrolling, while the main header could still be
// on screen. The rule checked here: main header visible ⇔ sticky header hidden.

test.describe.configure({ timeout: 120_000 });
test.skip(({ isMobile }) => isMobile, "desktop only");

const PAGES = [
  { path: "/", readyText: "Get in touch" },
  { path: "/menu", readyText: "Singles" },
  { path: "/challenge", readyText: "Current record holder" },
];

// -- Is any part of the element inside the window? --
async function onScreen(page: Page, selector: string) {
  return page.locator(selector).first().evaluate((el) => {
    const r = el.getBoundingClientRect();
    return r.bottom > 0 && r.top < window.innerHeight;
  });
}

// -- Same as onScreen, once the element has stopped moving --
// The slide is a 0.3 s CSS transition, and starting it can take a while when the machine
// is busy with 3D. So read until two readings 0.5 s apart agree (at most ~10 s).
async function settledOnScreen(page: Page, selector: string) {
  let last: boolean | null = null;
  for (let i = 0; i < 20; i++) {
    await advance(page, 100);
    await page.waitForTimeout(500);
    const now = await onScreen(page, selector);
    if (now === last) return now;
    last = now;
  }
  throw new Error(`${selector} kept changing for 10 s`);
}

for (const { path, readyText } of PAGES) {
  test(`sticky header on ${path} shows only when the main header is gone`, async ({ page }) => {
    await pauseTime(page);
    await page.goto(path);
    await stepUntilLoaded(page, readyText);
    await expect(page.locator('header[class*="stickyHeader"]')).toHaveCount(1);

    // (not exactly where the main header touches the edge: there it counts as still on screen)
    for (const y of [0, 30, 100, 170, 250, 400, 800, 0]) {
      await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
      const mainVisible = await onScreen(page, 'header:not([class*="stickyHeader"])');

      const stickyVisible = await settledOnScreen(page, 'header[class*="stickyHeader"]');
      expect(stickyVisible, `scrolled ${y}px, main header visible: ${mainVisible}`).toBe(
        !mainVisible,
      );
    }
  });
}
