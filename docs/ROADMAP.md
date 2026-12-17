# ProfitCalc roadmap

ProfitCalc is an offline-first profit calculator for e-commerce sellers, resellers and
small retailers. It runs on iOS and Android, built with Expo (SDK 58), React Native and
strict TypeScript.

## Product decisions

| Topic | Decision |
| --- | --- |
| Default currency | MKD (configurable). EUR, USD and other ISO currencies built in. Currency is a display unit per product; no exchange rates are fetched. |
| Default VAT | 18% (North Macedonia standard rate), configurable per product and in settings. |
| Arithmetic | `decimal.js` everywhere in the calculation engine. Amounts are stored as decimal strings, never as floats. Rounding happens only at display/export time (half-up, 2 decimals). |
| Storage | `expo-sqlite`, fully offline. Settings, products, calculation history and the premium entitlement cache live in one database. |
| Account | None. No login, no ads, no analytics, no network calls except the store billing SDKs. |
| Monetization | Free tier plus a one-time $3.99 non-consumable `profitcalc_premium` purchase through StoreKit (iOS) and Google Play Billing (Android) via `expo-iap`, with restore. |

### Free vs premium

| Feature | Free | Premium |
| --- | --- | --- |
| Profit, margin and markup calculator | Yes | Yes |
| VAT inclusive / exclusive pricing | Yes | Yes |
| All cost lines and marketplace / payment fees | Yes | Yes |
| Saved products | Up to 5 | Unlimited |
| Calculation history | Last 20 | Unlimited |
| Discount profitability simulator | No | Yes |
| Target margin / required selling price | No | Yes |
| Contribution margin and break-even ROAS | No | Yes |
| Product comparison | No | Yes |
| CSV and PDF export | No | Yes |
| Backup and restore | Yes | Yes |

Backup and restore stay free on purpose: a user's own data should never be held hostage.

## Formulas

All per-unit. `v` = VAT rate, `d` = discount rate.

* `listGross` / `listNet`: the entered selling price converted with `v` depending on the
  "price includes VAT" flag.
* `netRevenue = listNet × (1 − d)`, `grossRevenue = netRevenue × (1 + v)`, `vat = grossRevenue − netRevenue`.
* Percentage fees (marketplace commission + payment processing) are charged on the gross
  (VAT-inclusive) price by default, as most marketplaces do; this is configurable to net.
* `variableCosts = productCost + shipping + packaging + otherCosts + percentageFees + fixedFees`
* `contributionMargin = netRevenue − variableCosts` (before advertising)
* `profit = contributionMargin − advertisingPerUnit`
* `margin = profit / netRevenue`, `markup = profit / totalCosts`
* `breakEvenRoas = adRevenue / contributionMargin`, where `adRevenue` is gross by default
  (ad platforms report VAT-inclusive revenue). Undefined when contribution ≤ 0.
* Required net price for target margin `m`: `P = F / (1 − k − m)`, with `F` all fixed
  per-unit costs and `k` the effective percentage-fee rate on net price. Undefined when
  `1 − k − m ≤ 0`.
* Discount simulator: for each discount, profit per unit and the sales uplift needed to
  keep total profit unchanged: `baseProfit / discountedProfit − 1`.

## Architecture

```
src/
  app/                 expo-router screens only (thin)
  domain/              pure TypeScript, no React Native imports, 100% unit tested
    calc/              decimal helpers, profit engine, pricing, discount, ROAS
    currency.ts        currency catalogue and formatting
    product.ts         product model, zod schemas, defaults
  data/                SQLite: connection, migrations, repositories, backup/restore
  features/
    export/            CSV and PDF builders (pure) + share adapters
    premium/           IAP service, entitlement store, gating helpers
  state/               React contexts (settings, premium)
  ui/                  theme tokens, reusable components
```

Business logic never lives in screens; screens call domain functions and repositories.

## Stages

1. **Foundation**: Expo + TS strict, jest, calculation engine with exhaustive tests. ✅ verify: `npm test`, `npm run typecheck`.
2. **UI shell**: theme (light/dark/system), component library, tab navigation, calculator screen, onboarding, settings, privacy policy.
3. **Persistence**: SQLite migrations, products, history, settings, JSON backup/restore.
4. **Premium tools**: discount simulator, target price, contribution / ROAS, comparison, CSV/PDF export.
5. **Monetization**: `expo-iap` purchase + restore, entitlement cache, gating.
6. **Release readiness**: `eas.json`, app config (bundle ids, icons, splash), store listing notes, TestFlight / Play internal testing checklist.

## Open items needing the owner

* Apple Developer Program and Google Play Console accounts (required for IAP products,
  TestFlight and Play testing).
* Final bundle identifier (default `mk.profitcalc.app`).
* Privacy policy hosting URL (store listings require a public URL; the in-app copy is bundled).
