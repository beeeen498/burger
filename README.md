# 🍔 Smash'd — Neobrutalist Burger Restaurant

A full-stack burger restaurant web app built as a portfolio project. Features real-time 3D burger building, a live admin dashboard, customer auth, a multi-step checkout flow, and a hidden secret menu with its own discovery storyline.

> **Live demo:** [smashd-beta.vercel.app](https://smashd-beta.vercel.app)

![Smash'd homepage: a 3D burger in a retro TV frame](docs/screenshots/hero.jpg)

---

## What Makes This Different

This isn't a template or a tutorial follow-along. Every feature, design decision, and interaction was built from scratch.

- **3D burger builder** — pick ingredients and watch your burger stack in real time using React Three Fiber. Every patty, cheese slice, and bun type is a separate mesh inside a single GLB file
- **Full admin dashboard** — manage orders, edit menu items and prices, toggle kitchen status, set promo codes, update challenge records — all persisted to Supabase with live updates
- **Real-time order flow** — place an order as a customer, advance it as admin, and watch the status stepper update live via Supabase Realtime
- **Secret menu** — a multi-step discovery flow: a mysterious popup, a hidden interaction on the hero burger, a ransom-note styled password reveal, a lock icon on the menu page, and a 24-hour access timer
- **Neobrutalist design system** — thick borders, offset shadows, chunky fonts, bold palette. No Tailwind — hand-written SCSS Modules with CSS variables throughout

---

## Tech Stack

| Layer | Tech |
|-------|------|
| Framework | Next.js 16 (App Router, Turbopack) |
| Language | TypeScript |
| Styling | SCSS Modules |
| Database & Auth | Supabase (Postgres, Auth, Realtime, RLS) |
| 3D | React Three Fiber, Three.js, Drei |
| State | Zustand (cart, orders, loading) |
| Animations | GSAP + ScrollTrigger |
| Charts | Recharts |
| Toasts | Sonner |
| Deployment | Vercel |

---

## Features

### Customer-Facing

- **Menu page** — filterable grid of items with 3D models, badges (Chef's Pick, Most Popular, New, Sold Out), breakfast greyed out outside 07:00–11:00 (visitor's local clock), and inline add-to-cart
- **Build Your Own Burger** — category-based ingredient selector with live 3D preview, nutrition panel, calorie tracking, surprise randomizer, and shareable URLs
- **Item detail pages** — topping customization, side item selector with 3D model swapping
- **Burger of the Day** — admin-controlled featured item with its own 3D display
- **Secret menu** — daily password, 24-hour access timer, unique burger cards with themed variants (classified dossier, corrupted glitch, retro diner)
- **Burger Challenge** — leaderboard with record holder, patty count, and time to beat — all fetched from Supabase
- **Multi-step checkout** — delivery/pickup toggle, address form, tip selection, promo codes validated against Supabase, card form with brand detection; items in the bag are checked again before ordering (sold out or outside opening hours → shown with a Remove button)
- **Order confirmation** — receipt UI with order details, status stepper, referral code
- **Customer auth** — signup, login, order history page
- **Kitchen status** — live open/closing soon/closed banner. When closed, checkout shows "orders will be delivered tomorrow"

### Admin Dashboard

- **Orders** — live feed via Supabase Realtime, status advancement (received → preparing → ready → delivered), cancel/delete, customer details with address and phone
- **Menu Management** — toggle sold out/chef's pick/new, inline price editing, burger of the day picker, slide-in add/edit drawer
- **Settings** — kitchen open/close toggle, opening hours, secret menu password, promo code and discount percentage
- **Challenge Management** — update record holder, patty count, time to beat, hall of fame
- **Dashboard** — order count, revenue, orders-per-hour bar chart, busy status indicator, greeting based on time of day
- **Auth** — SSR cookie-based sessions, proxy-based route protection

---

## Architecture Decisions

- **Thin route files** — each `app/[page]/page.tsx` imports a single page component. All logic lives in `components/`
- **Component grouping** — `components/[group]/ComponentName/ComponentName.tsx` with co-located SCSS modules
- **SCSS Modules over Tailwind** — full control over the neobrutalist design system. Nesting mirrors JSX structure with block-separating comments
- **Zustand stores** — `useCartStore` (localStorage), `useOrderStore` (sessionStorage), `useLoadingStore` for global state
- **WebGL context management** — bidirectional IntersectionObserver with 100ms debounce to mount/unmount 3D canvases and prevent context crashes
- **Secret menu utilities** — centralized `isSecretMenuActive()` with custom events and interval checks for timer expiry
- **`.maybeSingle()` over `.single()`** — properly distinguishes "not found" from real Supabase errors
- **Supabase SSR auth** — `createBrowserClient` for client, cookie-based sessions, proxy route protection (Next.js 16 replaced `middleware.ts`)

---

## Screenshots

| Menu | Burger builder |
|------|----------------|
| ![Menu with burger of the day and category filters](docs/screenshots/menu.jpg) | ![Burger builder with a live 3D preview and nutrition facts](docs/screenshots/builder.jpg) |
| **Secret menu** | **Checkout** |
| ![Secret menu with 3D burgers and an access countdown](docs/screenshots/secret-menu.jpg) | ![Checkout with delivery or pickup, tip and promo code](docs/screenshots/checkout.jpg) |
| **Order confirmation** | **Admin dashboard** |
| ![Receipt-style order confirmation](docs/screenshots/confirmation.jpg) | ![Admin dashboard with today's orders, revenue and orders per hour](docs/screenshots/admin-dashboard.jpg) |
| **Admin orders (live)** | |
| ![Admin orders list that updates live, with one-click status changes](docs/screenshots/admin-orders.jpg) | |

Screenshots are made with `pnpm screenshots:readme` (production build, recorded menu data, nothing saved to the database).

---

## Getting Started

### Prerequisites

- Node.js 20.9+ (Next.js 16 requirement; developed on Node 22)
- A Supabase project

### Setup

```bash
# Clone the repo
git clone https://github.com/beeeen498/burger.git
cd burger

# Install dependencies
pnpm install

# Add environment variables
# Create .env.local with the two variables listed below
# (your Supabase URL and anon key)

# Run development server
pnpm dev
```

### Environment Variables

```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

---

## Database

The project uses Supabase with the following tables:

- `menu_items` — all regular menu items with prices, categories, ingredients, badges
- `secret_menu_items` — secret menu burgers, never appear in regular menu
- `orders` — customer orders with items, totals, status, customer info, scheduled delivery
- `restaurant_settings` — kitchen status, hours, secret menu password, promo code, burger of the day
- `challenge` — burger challenge record holder and stats

Row Level Security is enabled on all tables with policies for admin access and customer data isolation.

---

## Known Limitations

- Payment is demo-only — no real Stripe integration (card form validates format but doesn't charge)
- Delivery map/GPS tracking is not implemented
- Order status Realtime subscription has intermittent issues with Supabase channel lifecycle in React Strict Mode
- 3D models are low-poly and authored in Blender — not production-grade assets

---

## Lessons Learned

- `useGLTF` caches aggressively — rename the GLB file to bust the cache when meshes change
- `overflow-x: hidden` on a parent breaks `position: sticky` on children
- Too many WebGL contexts crash the browser — use IntersectionObserver to unmount offscreen canvases
- Next.js 16 async params — `params` must be awaited; synchronous access returns `undefined`
- Zustand hydration timing — gate redirects on `persist.hasHydrated()` to avoid premature state reads
- React Strict Mode double-invocation can prematurely clear data — snapshot into a `useRef`
- Never compress GLB files in place without a backup — Draco compression can corrupt models irreversibly

---

## Testing

Two kinds of tests:

- **Unit tests** ([Vitest](https://vitest.dev)): plain logic in `lib/` (opening hours, cart
  availability, money rounding, model paths). Files sit next to the code: `lib/*.test.ts`.
  No browser, no build: they run in under a second.

  ```bash
  pnpm test:unit
  ```

- **End-to-end tests** (Playwright, below): a real browser clicks through the site.

End-to-end tests use [Playwright](https://playwright.dev) on the **production build**
(`pnpm build` + `pnpm start` on port 3100, started automatically).

```bash
# First time only: download the test browser
pnpm exec playwright install chromium

# Run all tests (desktop + phone)
pnpm test:e2e

# Open the report of the last run (pictures of any differences)
pnpm exec playwright show-report
```

**Screenshot tests** (`e2e/visual.spec.ts`) compare 6 pages, at desktop and phone size,
with approved pictures in `e2e/__screenshots__/`. A difference fails the test.

- They run **in CI only** (Linux). The approved pictures are made there, and a Mac draws fonts
  slightly differently, so on a Mac they are skipped.
- Changed the look **on purpose**? On GitHub: Actions → CI → **Run workflow**, pick the branch,
  tick "Make new screenshots". Download the `screenshots` file from the run page, look at the
  pictures, then copy them into `e2e/__screenshots__/` and commit.
- A failed CI run has a `playwright-report` download: the report plus `test-results/` with the
  new pictures (`*-actual.png`).
- 3D canvases are covered with pink boxes (they move); background shapes and the logo
  glitch are hidden (`e2e/screenshot.css`). Check those by eye.

**Click-through tests** (`e2e/flows.spec.ts`, desktop) use the site like a visitor:
cart, checkout (the order save is faked inside the test, never sent), and the secret menu
(including the Ctrl+Shift+K dev shortcut).

**No real backend in tests.** Supabase answers are replayed from `e2e/fixtures/supabase.har`
(codes replaced with `TESTCODE` / `TESTPROMO`); anything not recorded fails instead of going online.
After changing menu data or queries, record again (reads only, needs `.env.local`):
`pnpm e2e:record`

**CI:** every pull request runs type check, lint (`pnpm lint`: errors fail, warnings don't), build and all tests on GitHub
(`.github/workflows/ci.yml`). It needs the repo secrets `NEXT_PUBLIC_SUPABASE_URL` and
`NEXT_PUBLIC_SUPABASE_ANON_KEY` (Settings → Secrets and variables → Actions).
If it fails, download `playwright-report` from the run page to see the pictures.

Tip: if a site is already running on port 3100, the tests reuse it. Rebuild it after code changes.

---

## Project Docs

- [Feature map](docs/FEATURES.md): every feature, where it lives, and how to check it
- [Dev log](docs/DEVLOG.md): what changed, session by session
- [Debug log](docs/DEBUG.md): solved bugs and lessons
- [Health check (2026-12-04)](docs/reviews/2026-12-04-health-check.md): open issues and safety nets to add

---

## Built By

**Ben** — [GitHub](https://github.com/beeeen498)