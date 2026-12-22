---
type: Architecture
title: "Architecture"
description: "Routes, build pipeline, data files and hosting of oriz-cards."
tags: [architecture]
generated: { by: "omp/gemini-4-carbon", at: "2026-12-22T20:00:00Z" }
---

# Architecture

## Routes (under `/cards/`)

- `/` home, `/finder/`, `/compare/`, `/pick/`, `/lounge/`, `/rewards/`, `/fee-waiver/`, `/forex/`,
  `/interest/`, `/statement/`: tool pages built by `components/shell/ToolPage.tsx` with WebApplication, HowTo,
  FAQPage and BreadcrumbList JSON-LD. Tool copy lives in `lib/cards/registry.ts`.
- `/c/<id>/`: pre-rendered page for every checked card and every credit card (about 1,400 pages).
- `/card/?id=<id>&issuer=<issuer>`: client page for the other cards, read from `/cards/data/cards/<issuer>.json`.
- `/issuers/` and `/issuers/<issuer>/`: one page per issuer.
- `/privacy/`, `/sitemap.xml`, `404.html`.

## Build

1. `scripts/build-data.ts` reads `data/cards/*.json` and writes `public/data/index.json` (slim index, about
   76 KB gzip) and `public/data/cards/<issuer>.json`.
2. `next build --webpack` exports to `out/`.
3. `scripts/postbuild.ts` flattens RSC segment files, checks every asset URL carries `/cards`, runs Pagefind into
   `out/pagefind/`, and fails above 19,000 files (about 8,550 today).
4. `scripts/check-budget.ts` checks 220 KB gzip first-load JS per page (largest is `/statement/`, about 204 KB).

## Location

Since 2026-12-11 this repo is a submodule of the `oriz-apps` umbrella at `apps/oriz-cards/` (it was
`repos/own/public/oriz-cards` before). No script, config or workflow uses a path outside the repo. The oriz-kit
tarballs live in `vendor/` (`file:` dependencies in `package.json` and `pnpm-workspace.yaml`); refresh them by
copying from `../../../oriz-misc/subs/oriz-kit/.tarballs`.

## Hosting

Worker `oriz-cards`, static assets only, `assets.base_path` `/cards`, `workers_dev: true`. GitHub Actions
`deploy.yml` deploys on push to main with the `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` secrets.
