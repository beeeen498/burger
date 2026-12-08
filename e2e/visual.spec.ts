import {
  test,
  expect,
  pauseTime,
  stepUntilLoaded,
  scrollThrough,
  movingParts,
  SCREENSHOT_CSS,
} from "./helpers";

// ----- "Before" screenshots of the main pages -----
// Compared pixel by pixel on every CI run. The approved pictures are made on Linux (CI),
// so on a Mac these tests are skipped (fonts are drawn differently there).
// Changed the look on purpose? GitHub → Actions → CI → "Run workflow" with
// "Make new screenshots", download them, look, then commit them (see README "Testing").
test.skip(process.platform !== "linux", "approved screenshots are made on Linux: they run in CI");

// readyText: visible only once the page content is really shown
// fullPage: false for one-screen layouts (100vh): full-page capture stretches the window and breaks them
// scroll: only pages with scroll-triggered animations (scrolling the menu would start ~30 3D burgers)
const PAGES = [
  {
    name: "home",
    path: "/",
    readyText: "Get in touch",
    fullPage: true,
    scroll: true,
    settleMs: 4000, // Lineup cards fade in; 1.5 s was sometimes too short on a busy machine
  },
  { name: "menu", path: "/menu", readyText: "Singles", fullPage: true },
  { name: "item-202", path: "/menu/202", readyText: "Add to Cart", fullPage: true },
  { name: "build", path: "/build", readyText: "Add to Cart", fullPage: false },
  {
    name: "challenge",
    path: "/challenge",
    readyText: "Current record holder",
    fullPage: true,
    scroll: true,
    settleMs: 4000, // count-ups take 3.5 s
  },
  { name: "checkout-empty", path: "/checkout", readyText: "Nothing to Checkout", fullPage: true },
];

// -- 3D is drawn by the CPU in the test browser: heavy pages need time --
test.describe.configure({ timeout: 120_000 });

for (const { name, path, readyText, fullPage, scroll, settleMs } of PAGES) {
  test(`${name} looks the same`, async ({ page }) => {
    await pauseTime(page);
    await page.goto(path);
    await stepUntilLoaded(page, readyText);
    if (scroll) await scrollThrough(page, settleMs);

    await expect(page).toHaveScreenshot(`${name}.png`, {
      fullPage,
      mask: movingParts(page),
      stylePath: SCREENSHOT_CSS,
      timeout: 30_000, // full-page capture with 3D on it is slow in the test browser
    });
  });
}
