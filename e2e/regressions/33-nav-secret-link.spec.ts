import { test, expect, pauseTime, stepUntilLoaded, stepUntilVisible, advance } from "../helpers";

// ----- Review item #33: the nav's secret link only appeared after changing page -----
// Failed before the fix, passes after it. Desktop only (not about screen size).

test.describe.configure({ timeout: 120_000 });
test.skip(({ isMobile }) => isMobile, "desktop only");

test("#33 nav shows the secret link right after unlocking", async ({ page }) => {
  // -- Trail steps 1–2 already done (what Ctrl+Shift+K sets) --
  await page.addInitScript(() => {
    localStorage.setItem("secretMenu_whisperDone", "yes");
    localStorage.setItem("secretMenu_burgerClicked", "yes");
  });
  await pauseTime(page);
  await page.goto("/menu");
  await stepUntilLoaded(page, "Singles");
  await advance(page, 2500); // the lock appears 2 s after load

  await page.getByRole("button", { name: "Secret menu" }).click();
  const input = page.getByPlaceholder("Enter code...");
  await stepUntilVisible(page, input);
  await input.fill("TESTCODE");
  await input.press("Enter");
  await expect(page.getByText("Secret menu unlocked")).toBeVisible();

  // -- Same page, no refresh: the nav link is there --
  await expect(
    page.getByRole("main").getByRole("link", { name: "🔒 Secret Menu" }),
  ).toBeVisible();
});
