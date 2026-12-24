# Oriz Cards

Free Indian card tools at [oriz.in/cards](https://oriz.in/cards/): a screener for 2,900+ credit, debit,
prepaid and forex cards, side-by-side compare, best card for your monthly spend, lounge finder, reward value,
fee waiver, forex markup and minimum-due interest calculators, and a CSV statement categorizer. Everything runs
in your browser.

Information only, not financial advice. Confirm terms in the issuer's KFS and MITC.

From the repository root, use the package in `site/`:

```sh
cd site
pnpm install
pnpm build
pnpm preview   # http://127.0.0.1:4325/cards/
```

This repo is one app inside the [oriz-apps](https://github.com/chirag127/oriz-apps) umbrella, at
`subs/oriz-apps-oriz-cards/`. It builds on its own: the kit packages ship as tarballs in `site/vendor/`.

See `AGENTS.md` and `okf/` for details. MIT licensed.
