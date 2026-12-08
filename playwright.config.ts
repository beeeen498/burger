import { defineConfig, devices } from "@playwright/test";

// ----- Playwright settings -----
// Tests run against the production build (pnpm build + pnpm start),
// the same code visitors get. Port 3100 so it never clashes with `pnpm dev` on 3000.

const PORT = 3100;
const BASE_URL = `http://localhost:${PORT}`;

export default defineConfig({
  // -- Where tests live --
  testDir: "./e2e",

  // -- Approved "before" screenshots, saved in Git next to the tests --
  snapshotPathTemplate: "{testDir}/__screenshots__/{projectName}/{testFilePath}/{arg}{ext}",

  // -- Fail the CI run if someone leaves test.only in the code --
  forbidOnly: !!process.env.CI,

  // -- Retry once on CI only (slow machines); locally a failure is a failure --
  retries: process.env.CI ? 1 : 0,

  // -- The 3D pages are heavy (drawn by the CPU): one test at a time on CI, max 3 locally --
  workers: process.env.CI ? 1 : 3,

  // -- HTML report, opened with `pnpm exec playwright show-report` --
  reporter: [["html", { open: "never" }], ["list"]],

  use: {
    baseURL: BASE_URL,
    // -- Same time zone and language on every machine (dates, kitchen hours) --
    timezoneId: "UTC",
    locale: "en-US",
    // -- Keep evidence only when something fails --
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },

  expect: {
    toHaveScreenshot: {
      // -- Freeze CSS animations so screenshots are the same every run --
      animations: "disabled",
      // -- Allow tiny anti-aliasing differences (0.1% of pixels) --
      maxDiffPixelRatio: 0.001,
    },
  },

  // -- Two screen sizes: many components change layout by width --
  // -- "record" only exists when RECORD=1 (pnpm e2e:record), so normal runs never touch real Supabase --
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } },
    },
    {
      name: "phone",
      // iPhone size, run in Chromium (the only browser we install)
      use: { ...devices["iPhone 13"], browserName: "chromium" },
    },
    ...(process.env.RECORD
      ? [
          {
            name: "record",
            testMatch: /tools\/record-supabase\.ts/,
            use: { ...devices["Desktop Chrome"] },
          },
        ]
      : []),
    // -- "readme" only exists when README_SHOTS=1 (pnpm screenshots:readme) --
    ...(process.env.README_SHOTS
      ? [
          {
            name: "readme",
            testMatch: /tools\/readme-screenshots\.ts/,
            use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } },
          },
        ]
      : []),
  ],

  // -- Build and start the site before testing; reuse it if already running locally --
  // -- On CI the workflow has already built it (its own step), so only start it --
  webServer: {
    command: process.env.CI ? `pnpm start -p ${PORT}` : `pnpm build && pnpm start -p ${PORT}`,
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
  },
});
