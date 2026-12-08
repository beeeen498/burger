import { test, expect, pauseTime, stepUntilLoaded, advance } from "../helpers";

// ----- Card form styles never applied (found 2026-12-08) -----
// The styles were nested under `.cardForm`, a class the page no longer used, so the card
// brand showed as plain text under the field and expiry/CVV were stacked. Desktop only.

test.describe.configure({ timeout: 120_000 });
test.skip(({ isMobile }) => isMobile, "desktop only");

test("card form: brand inside the card field, expiry and CVV side by side", async ({ page }) => {
  await pauseTime(page);
  await page.goto("/menu");
  await stepUntilLoaded(page, "Singles");
  await page
    .getByTestId("menu-card")
    .filter({ has: page.getByRole("heading", { name: "101", exact: true }) })
    .first()
    .getByRole("button", { name: "Add to Cart" })
    .click();
  await advance(page, 2000);
  await page.goto("/checkout");
  await stepUntilLoaded(page, "Pickup");
  await page.getByRole("button", { name: "Pickup", exact: true }).click();
  await page.getByPlaceholder("Email Address").fill("test@example.com");
  await page.getByRole("button", { name: "Proceed to Payment" }).click();

  const cardInput = page.getByPlaceholder("Card Number");
  await cardInput.fill("4242424242424242");
  const field = (await cardInput.boundingBox())!;
  const brand = (await page.getByText("Visa", { exact: true }).boundingBox())!;
  // -- The label sits inside the field, on the right --
  expect(brand.y).toBeGreaterThanOrEqual(field.y);
  expect(brand.y + brand.height).toBeLessThanOrEqual(field.y + field.height);
  expect(brand.x).toBeGreaterThan(field.x + field.width / 2);

  // -- Expiry and CVV on the same row --
  const expiry = (await page.getByPlaceholder("MM/YY").boundingBox())!;
  const cvv = (await page.getByPlaceholder("CVV").boundingBox())!;
  expect(Math.abs(expiry.y - cvv.y)).toBeLessThan(2);
  // -- ...and together as wide as the card field, half each --
  expect(Math.abs(expiry.width - cvv.width)).toBeLessThan(2);
  expect(cvv.x + cvv.width).toBeGreaterThan(field.x + field.width - 2);
});
