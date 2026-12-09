import type { Page } from "@playwright/test";
import { test, expect, pauseTime, stepUntilLoaded, advance } from "./helpers";

// ----- Sticky header: slides in only once the page's main header is off screen -----
// Before, it appeared after 99 px of scrolling, while the main header could still be
// on screen. The rule checked here: main header visible ⇔ sticky header hidden.

test.describe.configure({ timeout: 120_000 });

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

// -- Wait until the element is (or isn't) on screen, then check it stays that way --
// The slide is a 0.3 s CSS transition, and starting it can take seconds when the machine is
// busy with 3D. (Two equal readings in a row weren't enough: a slide that hadn't started
// yet looked "settled" in the old position.)
async function expectOnScreen(page: Page, selector: string, expected: boolean, message: string) {
  const reading = async () => {
    await advance(page, 100);
    return onScreen(page, selector);
  };
  await expect.poll(reading, { message, timeout: 15_000, intervals: [250] }).toBe(expected);
  await page.waitForTimeout(1000);
  expect(await reading(), `${message} (changed again after 1 s)`).toBe(expected);
}

for (const { path, readyText } of PAGES) {
  test(`sticky header on ${path} shows only when the main header is gone`, async ({ page }) => {
    await pauseTime(page);
    await page.goto(path);
    await stepUntilLoaded(page, readyText);
    await expect(page.getByTestId("sticky-header")).toHaveCount(1);

    // (not exactly where the main header touches the edge: there it counts as still on screen)
    for (const y of [0, 30, 100, 170, 250, 400, 800, 0]) {
      await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
      const mainVisible = await onScreen(page, '[data-testid="main-header"]');

      await expectOnScreen(
        page,
        '[data-testid="sticky-header"]',
        !mainVisible,
        `scrolled ${y}px, main header visible: ${mainVisible}`,
      );
    }
  });
}

test("a page that doesn't exist shows the 404 page with the main header", async ({ page }) => {
  await page.goto("/no-such-page");
  await expect(page.getByRole("heading", { name: "404" })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId("main-header")).toBeVisible();
  await expect(page.getByRole("link", { name: "Browse Menu 🍔" })).toBeVisible();
});
