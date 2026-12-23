# TAXSCOPE

**India Tax Revenue Intelligence** — an editorial-style financial analytics platform for exploring Indian GST (Goods and Services Tax) collections, composition trends, statistical anomalies, and time-series forecasts.

**Live Demo:** [anugrah678.github.io/taxscope](https://anugrah678.github.io/taxscope/)

> **Disclaimer (`DEMO DATA`):** All revenue figures in this repository are generated deterministically from a synthetic dataset structured after public Ministry of Finance, GSTN, and RBI schemas. They are intended for product demonstration and analytical testing only and must not be cited as official government filings.

---

## Features

- **Reactive Global Filtering** — Filter by jurisdiction (`All India` or 15 state/UT buckets), financial year (`FY 2019-20` to `FY 2025-26`), fiscal month range (`Apr`–`Mar`), and tax component (`All GST`, `CGST`, `SGST`, `IGST`, `Cess`). Removable active filter chips keep the scope transparent across every section.
- **Editorial Hero & Revenue Snapshot** — Live animated SVG trajectory curve derived from the selected state's 7-year history, paired with cumulative collection totals (in `₹ Crore` and `₹ Lakh Crore`), YoY delta, peak month, anomaly count, and hover calculation context.
- **Interactive Revenue Analysis** — Recharts canvas switching between **Monthly** (current vs. prior-year dashed curve + period average line) and **Yearly** (clickable 7-year bar chart that updates the active FY).
- **Tax Composition & State Geography** — Clickable stacked component ribbon, horizontal bar chart, and Top 10 states leaderboard with progress meters and YoY growth for fast cross-filtering.
- **Multi-Method Anomaly Detection** — High-contrast obsidian ledger flagging unusual movements using four checks in parallel:
  - **Robust Z-Score** (median-centered, MAD-scaled)
  - **1.5× IQR Fences**
  - **2D Isolation Forest** (deterministic, 64 trees implemented in TypeScript over seasonal deviation % and MoM change %)
  - **Tax Composition Shift** (component share deviation on `All GST` views)
  - Selecting any row opens an inspection drawer with Actual vs. Expected context charts, triggered method badges, and statistical diagnostics. When `All India` is selected, both the national aggregate and individual states are screened so regional signals aren't masked.
- **Evaluated Time-Series Forecasting** — `3`, `6`, and `12`-month projections using a recency-weighted, pandemic-downweighted **Seasonal Damped Trend** model (`φ = 0.96`). Evaluated strictly out-of-sample on a 12-month holdout against a **Seasonal Naive (`t − 12`)** baseline using MAE, RMSE, and MAPE, with a widening empirical 95% confidence band.
- **Dynamic Analytical Insights** — Automatically generates up to 4 concise findings covering YoY growth, composition drivers, seasonality spread, and regional/anomaly comparisons for the active filters.
- **Client-Side Exports** — Download filtered monthly rows (`CSV`), KPI & model summary (`CSV`), anomaly signals log (`CSV`), charts (`SVG`), and a standalone printable **Executive Research Brief** (`HTML`, ready for Print → PDF).

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| UI & Runtime | React 19, TypeScript |
| Build Tool | Vite 8 |
| Styling | Tailwind CSS v4 (`@tailwindcss/vite`) |
| Visualization | Recharts 3 |
| Icons | `lucide-react` |
| Linting | `oxlint` |

---

## Getting Started

```bash
# 1. Clone the repository
git clone https://github.com/anugrah678/taxscope.git
cd taxscope

# 2. Install dependencies
npm install

# 3. Start the development server
npm run dev
```

### Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the local Vite dev server with HMR |
| `npm run build` | Type-check (`tsc -b`) and create a production build in `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run `oxlint` across the project |

---

## Project Structure

```text
taxscope/
├── index.html                        # Fonts (Newsreader, Inter, JetBrains Mono) & page metadata
├── public/                           # Static favicon & icons
├── src/
│   ├── App.tsx                       # Central FilterState, memoized analytics pipeline & layout
│   ├── index.css                     # Tailwind v4 theme tokens, hairline rules & animations
│   ├── types/tax.ts                  # Shared TypeScript interfaces & domain types
│   ├── data/gstDataset.ts            # Deterministic Mulberry32 synthetic GST panel (1,344 rows)
│   ├── services/apiClient.ts         # Repository interface prepared for backend migration
│   ├── lib/
│   │   ├── analytics.ts              # Filtering, KPIs, trend series, composition & state shares
│   │   ├── anomalyDetection.ts       # Z-Score, IQR, Isolation Forest & composition shifts
│   │   ├── forecasting.ts            # Seasonal Damped Trend model & holdout evaluation
│   │   ├── insights.ts               # Dynamic 4-card analytical narrative generator
│   │   ├── exportUtils.ts            # CSV, SVG & printable HTML brief exporters
│   │   └── formatters.ts             # Indian numbering (₹ Cr / ₹L Cr) & percent formatters
│   └── components/
│       ├── Header.tsx                # Sticky nav with scroll-tracked active underline
│       ├── Hero.tsx                  # Editorial intro, selectors & live SVG trajectory
│       ├── FilterBar.tsx             # Global filters & removable active chips
│       ├── RevenueOverview.tsx       # KPI snapshot & hover calculation strip
│       ├── RevenueTrendChart.tsx     # Monthly / Yearly Recharts visualization
│       ├── TaxComposition.tsx        # Component breakdown & Top 10 states ranking
│       ├── AnomalyMonitor.tsx        # Obsidian signals ledger with severity filters
│       ├── AnomalyDetail.tsx         # Slide-over inspection drawer & diagnostics chart
│       ├── ForecastSection.tsx       # Horizon switcher, confidence band & holdout metrics
│       ├── InsightsSection.tsx       # Numbered analytical brief
│       ├── DataSources.tsx           # Metadata, limitations & export actions
│       └── Footer.tsx                # Footer navigation & data disclaimer
├── tsconfig.json
└── vite.config.ts
```

---

## Dataset Overview

Defined in [`src/data/gstDataset.ts`](src/data/gstDataset.ts):

- **Coverage:** 14 major states + `Other States & UTs` + exact summed `All India` aggregate (**16 series × 84 months = 1,344 records**)
- **Time Span:** `FY 2019-20` through `FY 2025-26` (April 2019 – March 2026)
- **Components:** `CGST`, `SGST`, `IGST`, `CESS`, and `total` (all in `INR Crore`)
- **Reproducibility:** Seeded `Mulberry32` PRNG (`20260401`) ensures stable numbers across reloads
- **Embedded Structure:** State-specific composition biases, realistic fiscal-year seasonality (April reconciliation peak, October festive lift, March fiscal close), and **18 deterministic macro/regional shock events** (including the FY 2020-21 lockdown dip and rebound)

---

## Design System

- **Editorial Palette:** Warm ivory canvas (`#F5F3EE`), deep ivory accents (`#ECE9E1`), charcoal ink (`#202522`), obsidian dark bands (`#171C24`), cobalt blue (`#315CF5`), forest green (`#176B50`), and ochre (`#D77A43`).
- **Typography:** `Newsreader` (serif headings & KPI figures), `Inter` (UI & body text), and `JetBrains Mono` (labels & tabular numbers).
- **Layout:** Hairline rules instead of heavy drop shadows, full `tabular-nums` alignment, and `prefers-reduced-motion` support.

---

## Limitations & Backend Readiness

- **Statistical signals ≠ fraud:** Anomalies only highlight unusual deviations from seasonal baselines and can reflect macro shocks, annual reconciliations, rate changes, or filing shifts.
- **No district-level data:** Intentionally excluded since monthly district-wise GST data is not publicly published in India.
- **Backend migration:** Data fetching goes through `localDemoRepository` in [`src/services/apiClient.ts`](src/services/apiClient.ts), designed to be swapped for a FastAPI + MySQL backend. Note that `generateInsights()` in [`src/lib/insights.ts`](src/lib/insights.ts) currently imports `GST_DATASET` directly for state-vs-national comparisons, so pass `records` into it when connecting a live API.
