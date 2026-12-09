import { test, expect, stepUntilLoaded } from "./helpers";

// ----- Opening hours: breakfast (07:00–11:00) is greyed out at other times -----
// The visitor's own clock decides (tests run with timezone UTC, see playwright.config.ts).
// The time logic itself has unit tests: lib/menuHours.test.ts.

// -- Set the page's clock (local time = UTC in the tests) and open the menu --
async function openMenuAt(page: import("@playwright/test").Page, time: string) {
  const start = new Date(`2026-12-02T${time}:00Z`);
  await page.clock.setSystemTime(start);
  await page.clock.pauseAt(new Date(start.getTime() + 5_000));
  await page.goto("/menu");
  await stepUntilLoaded(page, "Singles");
  return page.getByTestId("menu-card").filter({ hasText: "Coffee" });
}

test("breakfast can be ordered at 09:00", async ({ page }) => {
  const coffee = await openMenuAt(page, "09:00");
  await expect(coffee.getByText("Available 07:00–11:00")).toHaveCount(0);
  await expect(coffee.getByRole("button", { name: "Add to Cart" })).toBeEnabled();
});

test("breakfast is greyed out at 15:00", async ({ page }) => {
  const coffee = await openMenuAt(page, "15:00");
  await expect(coffee.getByText("Available 07:00–11:00")).toBeVisible();
  for (const name of ["Add to Cart", "+", "−"]) {
    await expect(coffee.getByRole("button", { name, exact: true })).toBeDisabled();
  }
});
