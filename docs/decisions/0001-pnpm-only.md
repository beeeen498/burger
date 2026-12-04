# 0001 — Use pnpm as the only package manager

- Date: 2026-12-04
- Status: accepted

## Context

The repo had two lockfiles: `package-lock.json` (npm) and `pnpm-lock.yaml` (pnpm).
Local `node_modules` was installed with pnpm, the README says pnpm, and
`pnpm-workspace.yaml` exists. With two lockfiles, the two can drift apart, and a host
like Vercel may pick either one. That's how "works locally, breaks on deploy" happens.

## Options

- **Keep both:** no work, but they drift every time one tool installs something.
- **npm only:** comes with Node, but the local setup, the README and `pnpm-workspace.yaml`
  are all pnpm, so everything would need redoing.
- **pnpm only:** matches what's already used; faster installs; strict about undeclared
  dependencies.

## Decision

pnpm only. `package-lock.json` deleted. `"packageManager": "pnpm@11.5.0"` added to
`package.json`, so Corepack, Vercel and other machines use the same version.

## Consequences

- Install with `pnpm install`, add packages with `pnpm add`. Never `npm install`: it
  would create a new `package-lock.json`.
- Anyone cloning the project needs pnpm (`corepack enable` gives it).
- Verified: `pnpm install --frozen-lockfile` and `pnpm build` pass, and the Vercel preview
  of the pull request builds.
