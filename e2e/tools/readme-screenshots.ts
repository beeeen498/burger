import path from "node:path";
import type { Page } from "@playwright/test";
import { test, pauseTime, stepUntilLoaded, stepUntilVisible, advance } from "../helpers";

// ----- Screenshots for the README -----
// Run with: pnpm screenshots:readme
// Production build + the recorded Supabase answers (e2e/fixtures/supabase.har), so the
// real menu shows and nothing is written to the database (order saving is faked below).
// Saves JPEGs into docs/screenshots/. Admin pages need a real login: taken by hand.

test.describe.configure({ mode: "serial", timeout: 180_000 });

const OUT = path.join(__dirname, "..", "..", "docs", "screenshots");

async function shoot(page: Page, name: string) {
  await advance(page, 1500); // let entrance animations finish
  await page.screenshot({ path: path.join(OUT, `${name}.jpg`), type: "jpeg", quality: 80 });
}

async function open(page: Page, url: string, readyText: string) {
  await page.goto(url);
  await stepUntilLoaded(page, readyText);
}

test.beforeEach(async ({ page }) => {
  await pauseTime(page);
});

test("homepage hero", async ({ page }) => {
  await open(page, "/", "Get in touch");
  await shoot(page, "hero");
});

test("menu", async ({ page }) => {
  await open(page, "/menu", "Singles");
  await shoot(page, "menu");
});

test("burger builder", async ({ page }) => {
  await open(page, "/build", "Add to Cart");
  await shoot(page, "builder");
});

test("secret menu", async ({ page }) => {
  // -- Same path as e2e/flows.spec.ts: dev shortcut, then the (test) code --
  await open(page, "/menu", "Singles");
  await page.keyboard.press("Control+Shift+K");
  await page.reload();
  await stepUntilLoaded(page, "Singles");
  await advance(page, 2500);
  await page.getByRole("button", { name: "Secret menu" }).click();
  const input = page.getByPlaceholder("Enter code...");
  await stepUntilVisible(page, input);
  await input.fill("TESTCODE");
  await input.press("Enter");
  const enter = page.getByRole("link", { name: "🔓 Secret menu unlocked — tap to enter!" });
  await stepUntilVisible(page, enter);
  await enter.click();
  await stepUntilLoaded(page, "Secret Menu");
  await shoot(page, "secret-menu");
});

test("checkout and order confirmation", async ({ page }) => {
  // -- Saving the order is faked: nothing reaches the database --
  await page.route(/\/rest\/v1\/orders/, (route) => route.fulfill({ status: 201, json: {} }));
  await page.route(/\/rest\/v1\/rpc\/get_order_status/, (route) =>
    route.fulfill({ json: "preparing" }),
  );

  await open(page, "/menu", "Singles");
  await page
    .getByTestId("menu-card")
    .filter({ has: page.getByRole("heading", { name: "101", exact: true }) })
    .first()
    .getByRole("button", { name: "Add to Cart" })
    .click();
  await advance(page, 2000);
  await open(page, "/checkout", "Pickup");
  await page.getByRole("button", { name: "Pickup", exact: true }).click();
  await page.getByPlaceholder("Email Address").fill("hello@example.com");
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await shoot(page, "checkout");

  await page.getByRole("button", { name: "Proceed to Payment" }).click();
  await page.getByPlaceholder("Card Number").fill("4242424242424242");
  await page.getByPlaceholder("MM/YY").fill("1230");
  await page.getByPlaceholder("CVV").fill("123");

  await page.getByRole("button", { name: /Place Order/ }).click();
  await stepUntilLoaded(page, "ORDER SMASH'D! 🍔");
  await shoot(page, "confirmation");
});
