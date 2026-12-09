import { test, expect, stepUntilLoaded } from "./helpers";
import { isOpenAt, hoursLabel } from "../lib/menuHours";

// ----- Opening hours: breakfast (07:00–11:00) is greyed out at other times -----
// The visitor's own clock decides (tests run with timezone UTC, see playwright.config.ts).

const BREAKFAST = { available_from: "07:00:00", available_until: "11:00:00" };
const at = (time: string) => new Date(`2026-12-02T${time}:00`);

test.describe("isOpenAt (plain logic)", () => {
  test("open from the start time, closed from the end time", () => {
    expect(isOpenAt(BREAKFAST, at("06:59"))).toBe(false);
    expect(isOpenAt(BREAKFAST, at("07:00"))).toBe(true);
    expect(isOpenAt(BREAKFAST, at("10:59"))).toBe(true);
    expect(isOpenAt(BREAKFAST, at("11:00"))).toBe(false);
  });

  test("items without hours are always open", () => {
    expect(isOpenAt({ available_from: null, available_until: null }, at("03:00"))).toBe(true);
  });

  test("unreadable hours count as open (a typo must not hide food)", () => {
    expect(isOpenAt({ available_from: "7am", available_until: "11:00" }, at("15:00"))).toBe(true);
    expect(isOpenAt({ available_from: "25:00", available_until: "11:00" }, at("15:00"))).toBe(true);
    expect(isOpenAt({ available_from: "22:00", available_until: "02:00" }, at("15:00"))).toBe(true);
  });

  test("label shows hours without seconds", () => {
    expect(hoursLabel(BREAKFAST)).toBe("07:00–11:00");
  });
});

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
