import fs from "node:fs";
import path from "node:path";
import { test, expect, type Page } from "@playwright/test";

// ----- Record Supabase answers once, so tests can replay them -----
// Run with: pnpm e2e:record
// Visits the public pages on the production build (reads only: no orders, no forms),
// saves every Supabase REST/Auth answer into e2e/fixtures/supabase.har,
// then removes keys and swaps real secrets for fake ones.

const HAR_PATH = path.join(__dirname, "..", "fixtures", "supabase.har");

// -- Codes replaced with known test values, so tests can type them --
const SECRET_FIELDS: Record<string, string> = {
  secret_menu_password: "TESTCODE",
  promo_code: "TESTPROMO",
};

// -- Headers removed from every request/response (keys, sessions, stale sizes) --
const DROP_HEADERS = new Set([
  "apikey",
  "authorization",
  "cookie",
  "set-cookie",
  "content-length",
  "content-encoding",
]);

// -- Wait until the page stops talking to the network (max 5 s: 3D pages never go fully quiet) --
async function settle(page: Page) {
  await page.waitForLoadState("networkidle", { timeout: 5_000 }).catch(() => {});
}

test("record Supabase answers", async ({ browser }) => {
  test.setTimeout(10 * 60_000);
  fs.mkdirSync(path.dirname(HAR_PATH), { recursive: true });

  const context = await browser.newContext({
    recordHar: {
      path: HAR_PATH,
      urlFilter: /supabase\.co\/(rest|auth)\//,
      content: "embed",
    },
  });
  const page = await context.newPage();

  // -- Homepage: hero secret code, featured items --
  await page.goto("/");
  await settle(page);

  // -- Menu: all items, Burger of the Day, kitchen status, lock code --
  const menuAnswer = page.waitForResponse(
    (r) => r.url().includes("/rest/v1/menu_items") && r.url().includes("order=created_at"),
  );
  await page.goto("/menu");
  const items: { slug: string; category: string }[] = await (await menuAnswer).json();
  await settle(page);

  // -- Every item page that can be opened (singles and meals) --
  const slugs = items
    .filter((item) => item.category === "single" || item.category === "meal")
    .map((item) => item.slug);
  for (const slug of slugs) {
    await page.goto(`/menu/${slug}`);
    await settle(page);
  }

  // -- Challenge: record card --
  await page.goto("/challenge");
  await settle(page);

  // -- Closing the context writes the HAR file --
  await context.close();

  // ----- Clean the recording before it goes into Git -----
  const har = JSON.parse(fs.readFileSync(HAR_PATH, "utf8"));

  const scrub = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(scrub);
    if (value && typeof value === "object") {
      return Object.fromEntries(
        Object.entries(value).map(([key, v]) => {
          if (key in SECRET_FIELDS && typeof v === "string" && v !== "") {
            return [key, SECRET_FIELDS[key]];
          }
          return [key, scrub(v)];
        }),
      );
    }
    return value;
  };

  const keepHeader = (h: { name: string }) => !DROP_HEADERS.has(h.name.toLowerCase());

  for (const entry of har.log.entries) {
    entry.request.headers = entry.request.headers.filter(keepHeader);
    entry.request.cookies = [];
    entry.response.headers = entry.response.headers.filter(keepHeader);
    entry.response.cookies = [];

    const content = entry.response.content;
    if (!content?.text) continue;
    const text =
      content.encoding === "base64"
        ? Buffer.from(content.text, "base64").toString("utf8")
        : content.text;
    try {
      content.text = JSON.stringify(scrub(JSON.parse(text)));
      content.size = Buffer.byteLength(content.text);
      delete content.encoding;
    } catch {
      // not JSON: leave as is
    }
  }

  fs.writeFileSync(HAR_PATH, JSON.stringify(har, null, 2) + "\n");

  // ----- Prove the cleaning worked -----
  // (Not checked: the real codes appearing elsewhere, e.g. inside menu text.
  //  Everything here is already public on the site, which is a permanent demo.)
  const saved = fs.readFileSync(HAR_PATH, "utf8");
  expect(/"name":\s*"(apikey|authorization)"/i.test(saved), "a key header is still in the recording").toBe(false);
  expect(har.log.entries.length, "nothing was recorded").toBeGreaterThan(0);

  console.log(`Recorded ${har.log.entries.length} Supabase answers from ${slugs.length + 3} pages.`);
});
