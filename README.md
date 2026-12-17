# ProfitCalc

Profit, margin and pricing calculator for e-commerce sellers, resellers and small retailers.
iOS and Android, built with Expo SDK 58, React Native and strict TypeScript. Fully offline.

## Features

**Free**
* Profit, margin and markup per unit, updated live
* VAT-inclusive or VAT-exclusive prices (default 18%, MKD)
* Product cost, shipping, packaging, advertising and other costs
* Marketplace commission and payment fees, each with a percentage and a fixed part, charged on the gross or net price
* Discount on the selling price, break-even price
* Up to 5 saved products, last 20 calculations in history
* 20 currencies (MKD, EUR, USD, GBP, CHF, RSD, BGN, …), `1.234,56` or `1,234.56` number format
* English and Macedonian (follows the phone language, switchable in Settings)
* Light, dark or system theme
* JSON backup and restore

**Premium** — one-time $3.99 in-app purchase (`profitcalc_premium`), with restore
* Discount simulator with the sales lift needed to keep the same profit
* Selling price for a target margin or markup, after all fees and VAT
* Contribution margin, break-even ROAS / ACoS / CPA and target ROAS
* Product comparison
* CSV and PDF export of products and history
* Unlimited saved products and history

## Getting started

```bash
npm install
npm run verify        # typecheck + lint + tests
npx expo start        # most screens work in Expo Go; purchases need a development build
```

See [docs/RELEASE.md](docs/RELEASE.md) for store setup, EAS builds, TestFlight and Google Play.

## Project layout

```
src/
  app/          Expo Router screens (thin; no business logic)
  domain/       Pure TypeScript: decimal calculation engine, currencies, product + settings models
  data/         SQLite migrations, repositories, backup/restore
  features/     Calculator form, export (CSV/PDF), premium (entitlement controller + expo-iap adapter)
  state/        React providers: database, settings, theme, premium, calculator draft
  ui/           Theme tokens and reusable, accessible components
  content/      Privacy policy text
docs/           Roadmap, formulas, privacy policy, release guide
```

## Calculation rules

All amounts use `decimal.js` (40 significant digits, half-up rounding only when displayed). Formulas and
their edge cases (zero values, 100% discounts, unreachable targets) are documented in
[docs/ROADMAP.md](docs/ROADMAP.md#formulas) and covered by tests in `src/domain/calc/__tests__`.

## Purchases and security

There is no backend, by design (no accounts, no paid APIs). Purchases are handled by `expo-iap`:
* iOS: StoreKit 2 verifies transaction signatures on the device (`isTransactionVerifiedIOS`); revoked/refunded transactions are ignored.
* Android: Google Play Billing only returns purchases signed for this app; purchases are acknowledged after the entitlement is stored, so a crash replays them instead of losing them.
* The entitlement is cached in SQLite so Premium works offline, and is re-checked with the store on each launch and on restore.

Server-side receipt validation would be stronger against tampered/rooted devices; it can be added later
behind `StoreAdapter.isVerified` without touching the UI.

## Translations

Strings live in `src/i18n`: `en.ts` defines the shape and `mk.ts` must match it exactly (a missing
key is a type error, and a test checks nothing was left untranslated). Screens read them with `useT()`.
Validation and backup errors travel as codes and are translated in the UI.
