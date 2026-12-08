import type { Page, WebSocketRoute } from "@playwright/test";
import { test, expect } from "./helpers";

// ----- Account page: order status updates live -----
// A logged-in customer sees an order move to "Preparing" without refreshing.
// Everything is faked: login (a session cookie + /auth/v1/user), the orders list
// (/rest/v1/orders) and Supabase Realtime (its WebSocket). Nothing reaches Supabase.

test.skip(({ isMobile }) => isMobile, "desktop only");

// -- The project id from the recorded Supabase answers (e2e/fixtures/supabase.har) --
const PROJECT_REF = "getbisfkkxwbmfcaeazd";
const USER = {
  id: "00000000-0000-4000-8000-000000000001",
  email: "chef@example.com",
  aud: "authenticated",
  role: "authenticated",
  user_metadata: { full_name: "Test Chef" },
};
const ORDER = {
  id: "00000000-0000-4000-8000-0000000000aa",
  order_number: "SM-1001",
  status: "received",
  items: JSON.stringify([{ name: "101", quantity: 1 }]),
  total: 8.99,
  method: "pickup",
  placed_at: "2026-12-02T12:30:00Z",
};

// -- Logged in: the session cookie @supabase/ssr reads, with a token valid until 2100 --
async function fakeLogin(page: Page) {
  const b64 = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const expiresAt = 4102444800; // 2100-01-01
  const accessToken = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: USER.id, role: "authenticated", exp: expiresAt })}.fake`;
  const session = {
    access_token: accessToken,
    refresh_token: "fake-refresh",
    token_type: "bearer",
    expires_in: 3600,
    expires_at: expiresAt,
    user: USER,
  };
  await page.context().addCookies([
    { name: `sb-${PROJECT_REF}-auth-token`, value: `base64-${b64(session)}`, url: "http://localhost:3100" },
  ]);
  await page.route(/\/auth\/v1\/user/, (route) => route.fulfill({ json: USER }));
}

// -- Fake Realtime server: accepts channel joins and can send an order update --
// Messages are JSON arrays: [join_ref, ref, topic, event, payload] (realtime-js protocol 2.0.0).
async function fakeRealtime(page: Page) {
  const joined: { ws: WebSocketRoute; topic: string; filters: string[] }[] = [];
  await page.routeWebSocket(/supabase\.co\/realtime\//, (ws) => {
    ws.onMessage((raw) => {
      const [joinRef, ref, topic, event, payload] = JSON.parse(String(raw));
      if (event === "phx_join") {
        // -- Give each requested listener an id; updates are sent to that id --
        const listeners = payload.config.postgres_changes.map(
          (filter: object, i: number) => ({ ...filter, id: i + 1 }),
        );
        ws.send(JSON.stringify([joinRef, ref, topic, "phx_reply", { status: "ok", response: { postgres_changes: listeners } }]));
        joined.push({ ws, topic, filters: listeners.map((l: { filter?: string }) => l.filter) });
      } else {
        ws.send(JSON.stringify([joinRef, ref, topic, "phx_reply", { status: "ok", response: {} }]));
      }
    });
  });

  return {
    joined,
    // -- What Supabase sends when the admin changes the order's status --
    sendStatus(status: string) {
      for (const { ws, topic } of joined) {
        ws.send(JSON.stringify([null, null, topic, "postgres_changes", {
          ids: [1],
          data: {
            type: "UPDATE",
            schema: "public",
            table: "orders",
            commit_timestamp: "2026-12-02T13:00:05Z",
            errors: null,
            columns: [{ name: "id", type: "uuid" }, { name: "status", type: "text" }],
            record: { id: ORDER.id, status },
            old_record: { id: ORDER.id },
          },
        }]));
      }
    },
  };
}

test("account page: an order's status updates without a refresh", async ({ page }) => {
  await fakeLogin(page);
  // -- Like the real database: the orders list always has the latest status --
  let currentStatus = ORDER.status;
  await page.route(/\/rest\/v1\/orders/, (route) =>
    route.fulfill({ json: [{ ...ORDER, status: currentStatus }] }),
  );
  const realtime = await fakeRealtime(page);

  await page.goto("/account");
  const card = page.getByTestId("order-card").filter({ hasText: ORDER.order_number });
  await expect(card.getByText("Received")).toBeVisible({ timeout: 15_000 });

  // -- The page is listening, then the admin moves the order on --
  await expect.poll(() => realtime.joined.length, { timeout: 10_000 }).toBeGreaterThan(0);
  // -- Only this customer's orders are listened to --
  expect(realtime.joined[0].filters).toEqual([`user_id=eq.${USER.id}`]);
  currentStatus = "preparing";
  realtime.sendStatus("preparing");

  await expect(card.getByText("Preparing")).toBeVisible();
  await expect(card.getByText("Received")).toHaveCount(0);
});

test("account page: a failed orders request shows an error, not 'No orders yet'", async ({ page }) => {
  await fakeLogin(page);
  await page.route(/\/rest\/v1\/orders/, (route) =>
    route.fulfill({ status: 500, json: { message: "server error" } }),
  );
  await fakeRealtime(page);

  await page.goto("/account");
  await expect(
    page.getByRole("alert").filter({ hasText: "couldn't load your orders" }),
  ).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText("No orders yet")).toHaveCount(0);
});

test("account page: no answer for 8 s shows an error instead of a blank page", async ({ page }) => {
  await fakeLogin(page);
  // -- The orders request never answers --
  await page.route(/\/rest\/v1\/orders/, () => {});
  await fakeRealtime(page);

  await page.goto("/account");
  await page.clock.fastForward(9000);
  await expect(
    page.getByRole("alert").filter({ hasText: "couldn't load your orders" }),
  ).toBeVisible({ timeout: 15_000 });
});

test("account page: while loading, the footer stays at the bottom", async ({ page }) => {
  await fakeLogin(page);
  // -- The orders request never answers, so the page stays in its loading state --
  await page.route(/\/rest\/v1\/orders/, () => {});
  await fakeRealtime(page);

  await page.goto("/account");
  const footer = page.locator("footer");
  await expect(footer).toBeAttached({ timeout: 15_000 });
  const viewportHeight = page.viewportSize()!.height;
  const footerTop = await footer.evaluate((el) => el.getBoundingClientRect().top);
  expect(footerTop).toBeGreaterThanOrEqual(viewportHeight);
});
