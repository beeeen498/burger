import type { Page, Route } from "@playwright/test";
import { test, expect, stepUntilLoaded, advance, isAvailabilityCheck, askedIds } from "./helpers";

// ----- Checkout: cart items that are sold out or closed right now can't be ordered -----
// The checking logic itself has unit tests: lib/cartAvailability.test.ts.
// On the page: Coffee (breakfast, 07:00–11:00) in the bag.
// The availability request is faked with page.route (breakfast hours for every asked id);
// saving an order is faked too: nothing reaches Supabase.

test.describe("checkout page", () => {
  test.describe.configure({ timeout: 120_000 });
  test.skip(({ isMobile }) => isMobile, "desktop only");

  // -- Move the page's clock (local time = UTC in the tests) --
  async function setTime(page: Page, time: string) {
    const start = new Date(`2026-12-02T${time}:00Z`);
    await page.clock.setSystemTime(start);
    await page.clock.pauseAt(new Date(start.getTime() + 5_000));
  }

  async function addCoffeeAt0900(page: Page) {
    await page.route(
      isAvailabilityCheck,
      (route: Route) =>
        route.fulfill({
          json: askedIds(route).map((id) => ({ id, is_sold_out: false, available_from: "07:00:00", available_until: "11:00:00" })),
        }),
    );
    await setTime(page, "09:00");
    await page.goto("/menu");
    await stepUntilLoaded(page, "Singles");
    await page.getByTestId("menu-card").filter({ hasText: "Coffee" }).getByRole("button", { name: "Add to Cart" }).click();
    await advance(page, 2000);
  }

  async function fillPickupAndCard(page: Page) {
    await page.getByRole("button", { name: "Pickup", exact: true }).click();
    await page.getByPlaceholder("Email Address").fill("test@example.com");
    await page.getByRole("button", { name: "Proceed to Payment" }).click();
    await page.getByPlaceholder("Card Number").fill("4242424242424242");
    await page.getByPlaceholder("MM/YY").fill("1230");
    await page.getByPlaceholder("CVV").fill("123");
  }

  test("an item closed when checkout opens is blocked and can be removed", async ({ page }) => {
    await addCoffeeAt0900(page);
    await setTime(page, "15:00");
    await page.goto("/checkout");
    await stepUntilLoaded(page, "Your Order");

    await expect(page.getByText("Not available now (07:00–11:00)")).toBeVisible();
    await fillPickupAndCard(page);
    await expect(page.getByRole("button", { name: /Place Order/ })).toBeDisabled();
    await expect(page.getByText("Some items can't be ordered right now")).toBeVisible();

    await page.getByRole("button", { name: "Remove Coffee" }).click();
    await expect(page.getByText("Nothing to Checkout")).toBeVisible();
    await expect(page.getByText("Some items can't be ordered right now")).toHaveCount(0);
  });

  test("an item that closes while on checkout is caught on Place Order", async ({ page }) => {
    const saved: string[] = [];
    await page.route(/supabase\.co\/rest\/v1\/orders/, (route) => {
      saved.push(route.request().method());
      return route.fulfill({ status: 201, body: "" });
    });
    await addCoffeeAt0900(page);
    await page.goto("/checkout");
    await stepUntilLoaded(page, "Your Order");
    await expect(page.getByText("Not available now")).toHaveCount(0);
    await fillPickupAndCard(page);

    await setTime(page, "11:01");
    await page.getByRole("button", { name: /Place Order/ }).click();

    await expect(page.getByText("Some items can't be ordered right now")).toBeVisible();
    await expect(page.getByText("Not available now (07:00–11:00)")).toBeVisible();
    expect(saved).toEqual([]);
    await expect(page).toHaveURL(/\/checkout/);
  });
});
