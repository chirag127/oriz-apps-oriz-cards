# Oriz Cards: agent instructions

## Commands

Run in `site`; commands come from `site/package.json`.

- Install: `pnpm install`.
- dev: `pnpm run dev`.
- build: `pnpm run build`.
- typecheck: `pnpm run typecheck`.
- check: `pnpm run check`.
- lint: `pnpm run lint`.
- test: `pnpm run test`.
- check:budget: `pnpm run check:budget`.
- preview: `pnpm run preview`.

## Ownership

- This scope is `subs/oriz-apps/subs/oriz-apps-oriz-cards` inside the ORIZ family.
- Repository knowledge: [okf/index.md](./okf/index.md).
- Family instructions: [oriz-site AGENTS.md](../../../../AGENTS.md).
- Workspace standards: [C:/ws/AGENTS.md](../../../../../../../../AGENTS.md).
- Parent instructions: [AGENTS.md](../../AGENTS.md).
- Parent bundle: [okf/index.md](../../okf/index.md).
- Parent instructions: [AGENTS.md](../../AGENTS.md).
- Put implementation details and review lessons in the owning repository bundle. Work in the child first, then update parent Git pointers bottom-up.
- This checkout still uses Next.js according to its manifest. That is a retained implementation, not the family's current Astro direction.

## Rules

- Card data lives in `data/cards/<issuer>.json` (CardDoc, `lib/cards/types.ts`). Unknown values are `null`, never 0. `scripts/build-data.ts` writes `public/data/` (ignored by git) before each build.
- No AI picks cards or categories: card picks, compare summaries, explainers and statement categories come from rules in `lib/cards/`. Optional AI only explains numbers the tool already computed, with the not-advice note. Each helper passes a `feature` id from `AI_FEATURES` in `lib/ai.ts`, which sets its privacy floor: compare `any`; pick, rewards and interest `no-log` (they see the user's spend or balance); statement `local`. The user can only make a floor stricter on oriz.in/settings/.
- Keep every page at or under 220 KB gzip first-load JS and the build under 19,000 files.
- Unchecked (low confidence) cards are marked "Not checked yet" and their pages are `noindex`.
- Deploy only to workers.dev. Do not add oriz.in routes here.
- OKF notes in `okf/`. Update in place. Never create `log.md` or `CLAUDE.md`.
- Keep credentials out of tracked files. Preserve existing child work. Do not create CLAUDE.md or log.md.
