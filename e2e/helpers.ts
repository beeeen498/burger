import { AVAILABILITY_COLUMNS } from "../lib/cartAvailability";
import path from "node:path";
import { test as base, expect, type Locator, type Page, type Request, type Route } from "@playwright/test";

// ----- Shared test setup -----
// Every test imports `test` from here instead of "@playwright/test",
// so all of them get the same fake backend and the same clock.

const HAR_PATH = path.join(__dirname, "fixtures", "supabase.har");

// -- Wednesday 1 pm (UTC, see timezoneId in the config): kitchen open, mid-week --
export const FIXED_START = new Date("2026-12-02T13:00:00Z");

export const test = base.extend<{ fakeBackend: void }>({
  fakeBackend: [
    async ({ page }, use) => {
      // -- Start every test at the same moment; time keeps flowing from there (GSAP needs it) --
      await page.clock.install({ time: FIXED_START });

      // -- Supabase reads come from the recording; anything not recorded fails instead of going online --
      await page.routeFromHAR(HAR_PATH, {
        url: /supabase\.co\/(rest|auth)\//,
        notFound: "abort",
      });

      // -- Checkout's availability check isn't in the recording: answer "every item is available".
      //    (Unanswered, the database library retries after a pause, which never ends on a
      //    paused clock.) Tests about it set their own answer (e2e/checkout-availability.spec.ts) --
      await page.route(isAvailabilityCheck, (route) =>
        route.fulfill({
          json: askedIds(route).map((id) => ({ id, is_sold_out: false, available_from: null, available_until: null })),
        }),
      );

      // -- Live updates (Realtime) switched off: the socket opens but never sends anything --
      await page.routeWebSocket(/supabase\.co\/realtime\//, () => {});

      // -- Keep count of 3D model downloads still running (see stepUntilLoaded) --
      trackModelDownloads(page);

      await use();
    },
    { auto: true },
  ],
});

export { expect };

// -- Checkout's availability check (menu_items with exactly these columns) --
export function isAvailabilityCheck(url: URL) {
  return url.pathname.endsWith("/menu_items") && url.searchParams.get("select") === AVAILABILITY_COLUMNS;
}

// -- The menu item ids it asks about ("id=in.(a,b)") --
export function askedIds(route: Route): string[] {
  const filter = new URL(route.request().url()).searchParams.get("id") ?? "";
  return filter.replace(/^in\.\(|\)$/g, "").split(",").filter(Boolean);
}

const LOADING_SCREEN = '[data-testid="loading-screen"]';

// -- 3D model downloads still running, per page --
const pendingModels = new WeakMap<Page, Set<Request>>();

function trackModelDownloads(page: Page) {
  const pending = new Set<Request>();
  pendingModels.set(page, pending);
  page.on("request", (r) => {
    if (r.url().endsWith(".glb")) pending.add(r);
  });
  page.on("requestfinished", (r) => pending.delete(r));
  page.on("requestfailed", (r) => pending.delete(r));
  // -- Error answers count as done (e.g. the missing burger1.glb, review item #9) --
  page.on("response", (res) => {
    if (res.status() >= 400) pending.delete(res.request());
  });
}

// ----- Stepped time -----
// The test browser draws 3D on the CPU. If time runs freely, 3D pages redraw nonstop and
// the browser falls far behind. So screenshot tests pause the clock before the page opens
// and jump time forward: each jump draws ONE frame. Animations are time-based, so they
// still land in the right place.

// -- Pause the page clock (1 minute after FIXED_START). Call before page.goto --
export async function pauseTime(page: Page) {
  await page.clock.pauseAt(new Date(FIXED_START.getTime() + 60_000));
}

// -- Jump time forward in steps of at most 0.4 s --
// (GSAP "lag smoothing": a gap over 0.5 s between frames is treated as a freeze and barely moves.)
export async function advance(page: Page, ms: number) {
  for (let done = 0; done < ms; done += 400) {
    await page.clock.fastForward(Math.min(400, ms - done));
  }
}

// -- Step the paused clock until something appears (e.g. after a click) --
// Since Next 16.5 some updates wait on a timer, so with the clock paused they never show.
// A fixed wait can run before React has seen the click, so keep stepping until it's there.
export async function stepUntilVisible(page: Page, locator: Locator) {
  await expect
    .poll(async () => {
      await advance(page, 100);
      return locator.isVisible();
    }, { timeout: 10_000 })
    .toBe(true);
}

// -- Jump time forward until the page is really shown --
// Done when: loading screen gone, no 3D model still downloading, and `readyText` visible.
// (A page can show nothing while a 3D model is unpacked after download: review item #29,
//  so "downloaded" alone is not enough. The text proves the content is on screen.)
// 3 checks in a row, because some models are only requested after others (e.g. side items).
export async function stepUntilLoaded(page: Page, readyText: string) {
  const loadingScreen = page.locator(LOADING_SCREEN);
  const ready = page.getByText(readyText).first();
  const pending = pendingModels.get(page) ?? new Set();
  let quietChecks = 0;
  for (let i = 0; i < 240; i++) {
    await advance(page, 250);
    const loaded =
      (await loadingScreen.count()) === 0 && pending.size === 0 && (await ready.isVisible());
    quietChecks = loaded ? quietChecks + 1 : 0;
    if (quietChecks === 3) return;
    await page.waitForTimeout(100); // real time for downloads and unpacking
  }
  const stillLoading = [
    (await loadingScreen.count()) > 0 ? "loading screen visible" : "",
    ...[...pending].map((r) => `model ${new URL(r.url()).pathname}`),
    (await ready.isVisible()) ? "" : `text "${readyText}" not visible`,
  ].filter(Boolean);
  throw new Error(`Page still loading after 60 s: ${stillLoading.join(", ")}`);
}

// -- Scroll to the bottom and back, so scroll-triggered animations (GSAP cards, stats) run --
export async function scrollThrough(page: Page, settleMs = 1500) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < height; y += 400) {
    await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
    // -- A real moment for the page to notice the scroll (slow CI machines missed it) --
    await page.waitForTimeout(50);
    await advance(page, 100);
  }
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  // -- Let scroll-triggered animations finish (GSAP cards ~1.2 s, challenge count-ups 3.5 s) --
  await advance(page, settleMs);
}

// -- 2D background canvases (floating shapes, matrix rain): random every load --
const BACKGROUND_CANVAS = 'canvas[style*="pointer-events"], canvas[data-testid="matrix-rain"]';

// -- CSS applied while taking screenshots: hides the background canvases (same selector) --
export const SCREENSHOT_CSS = path.join(__dirname, "screenshot.css");

// -- Parts that move or change every second: covered in screenshots, checked in other tests --
export function movingParts(page: Page) {
  return [
    page.locator(`canvas:not(${BACKGROUND_CANVAS.replace(", ", "):not(")})`), // 3D burgers only
    page.getByTestId("botd-timer"), // countdown
  ];
}
