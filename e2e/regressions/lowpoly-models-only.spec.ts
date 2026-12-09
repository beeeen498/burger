import fs from "node:fs";
import path from "node:path";
import { test, expect, pauseTime, stepUntilLoaded, scrollThrough } from "../helpers";

// ----- A model with a low-poly copy is never loaded in its original version -----
// The originals of those models are left out of Vercel uploads (.vercelignore), so on the
// live site a request for one would be a broken model. Menu cards get their path from the
// database ("/3d-models/waffles.glb"): that path must go through lib/modelPaths too.
// Desktop only (not about screen size).

test.describe.configure({ timeout: 180_000 });
test.skip(({ isMobile }) => isMobile, "desktop only");

const LOWPOLY_DIR = path.join(__dirname, "..", "..", "public", "3d-models-lowpoly");
const NOT_UPLOADED = fs.readdirSync(LOWPOLY_DIR).map((file) => `/3d-models/${file}`);

// -- .vercelignore must list exactly those originals (no more, no less) --
test(".vercelignore leaves out exactly the originals that have a low-poly copy", () => {
  const ignored = fs
    .readFileSync(path.join(__dirname, "..", "..", ".vercelignore"), "utf8")
    .split("\n")
    .filter((line) => line.startsWith("public/3d-models/"))
    .map((line) => "/" + line.replace(/^public\//, "").trim());
  expect(ignored.sort()).toEqual([...NOT_UPLOADED].sort());
});

const PAGES = [
  { path: "/", readyText: "Get in touch" },
  { path: "/menu", readyText: "Singles" },
  { path: "/build", readyText: "Add to Cart" },
  { path: "/challenge", readyText: "Current record holder" },
];

for (const { path: url, readyText } of PAGES) {
  test(`${url} loads only the low-poly copy of simplified models`, async ({ page }) => {
    const wrong: string[] = [];
    page.on("request", (req) => {
      const pathname = new URL(req.url()).pathname;
      if (NOT_UPLOADED.includes(pathname)) wrong.push(pathname);
    });

    await pauseTime(page);
    await page.goto(url);
    await stepUntilLoaded(page, readyText);
    await scrollThrough(page); // menu cards load their model only once on screen
    await stepUntilLoaded(page, readyText);

    expect(wrong).toEqual([]);
  });
}
