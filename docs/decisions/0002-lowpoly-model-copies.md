# 0002 — Simplified 3D model copies in their own folder

- Date: 2026-12-08
- Status: accepted

## Context

The first load was slow: every page with 3D downloaded about 16 MB of models. Most of it was
hidden detail nobody sees: `burger.glb` had 980,000 points (the onion rings alone 700,000), and
`onion_rings_extra.glb` 1.36 million. The files were already compressed (Draco, WebP), so the
only way down was fewer points. The original models took a lot of hand work and must never be at
risk.

## Options

- **Overwrite the originals with simplified versions:** simplest, but the originals then only
  live in Git history.
- **Simplified copies in a new folder, originals untouched:** two copies of three files in the
  repo, but going back is one line.
- **Leave as is:** no risk, but about 14 s for the 3D on a 4G phone.

## Decision

Copies in `public/3d-models-lowpoly/`, made with meshoptimizer through glTF-Transform,
simplifying only chosen parts, each strength chosen by eye in a side-by-side viewer:

| File | Part | Strength (share of points kept) |
|---|---|---|
| burger.glb | onion rings, giant nugget, shrimps | 0.05 |
| burger.glb | donut buns | 0.2 |
| onion_rings_extra.glb | whole model | 0.05 |
| nuggets_extra.glb | whole model | 0.05 |
| waffles.glb | whole model | 0.05 (added 2026-12-09) |

Every other part is unchanged (checked triangle by triangle). `lib/modelPaths.ts` is the one
place that decides which folder a model loads from (`LOWPOLY_MODELS`). Menu items in the
database store a full path (`/3d-models/waffles.glb`); `resolveModelPath` sends those through
the same choice (used by `SimpleModelCanvas`: menu cards, small cards, "Surprise me").

## Consequences

- 3D download per page: 15.7 MB → 4.3 MB; all models in on simulated 4G: 14.2 s → 4.6 s.
- Stacking heights of the simplified layers shrink by under 0.2% (layers above sit a hair lower).
- The originals in `public/3d-models/` are never edited; an extra copy with checksums lives
  outside the repo. To go back for one model, remove its name from `LOWPOLY_MODELS`.
- A model changed in Blender later needs a new simplified copy, or its name removed from the list.
- `.vercelignore` keeps the originals of simplified models off Vercel (~17 MB less per
  deployment; Hobby has 10 GB deployment storage for the whole account). It must list exactly the
  files in `public/3d-models-lowpoly/`: `e2e/regressions/lowpoly-models-only.spec.ts` fails if a
  page still asks for one of those originals.
- Left out: nuggets inside the burger, potato chips and `nuggets.glb` (the tool couldn't simplify
  them further without changing the shape), milkshake (already low-poly).

## Correction (2026-12-09)

The first version said `waffles.glb` was unused, and only code paths were checked. Menu items in
the database have their own `model_path`: the Waffles, Onion Rings and Nuggets menu cards loaded
the originals, so after the first change the menu page downloaded onion rings and nuggets twice
(original + low-poly). Found by listing the model files the live menu page downloads.
