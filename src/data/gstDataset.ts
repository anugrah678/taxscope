import type { DataSourceMetadata, FinancialYear, MonthlyGstRecord, StateMeta } from '../types/tax';

export const ALL_INDIA = 'All India';

export const FINANCIAL_YEARS: FinancialYear[] = [
  'FY 2019-20',
  'FY 2020-21',
  'FY 2021-22',
  'FY 2022-23',
  'FY 2023-24',
  'FY 2024-25',
  'FY 2025-26',
];

export const DEFAULT_FINANCIAL_YEAR: FinancialYear = 'FY 2025-26';

export const FISCAL_MONTHS = [
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
  'Jan',
  'Feb',
  'Mar',
];

export const FISCAL_MONTHS_FULL = [
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
  'January',
  'February',
  'March',
];

/**
 * Deterministic PRNG (Mulberry32) so all illustrative DEMO numbers
 * remain stable across reloads and verifiable in analytics tests.
 */
function createSeededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * State weights modelled loosely after public macro GST proportions.
 * These are ILLUSTRATIVE DEMO parameters, NOT official PIB/GSTN filings.
 */
export const STATES_META: StateMeta[] = [
  {
    name: 'Maharashtra',
    code: 'MH',
    region: 'West',
    baseShare: 0.168,
    growthFactor: 1.012,
    compositionBias: { cgst: 0.185, sgst: 0.245, igst: 0.495, cess: 0.075 },
  },
  {
    name: 'Gujarat',
    code: 'GJ',
    region: 'West',
    baseShare: 0.088,
    growthFactor: 1.018,
    compositionBias: { cgst: 0.165, sgst: 0.215, igst: 0.545, cess: 0.075 },
  },
  {
    name: 'Karnataka',
    code: 'KA',
    region: 'South',
    baseShare: 0.082,
    growthFactor: 1.024,
    compositionBias: { cgst: 0.195, sgst: 0.255, igst: 0.485, cess: 0.065 },
  },
  {
    name: 'Tamil Nadu',
    code: 'TN',
    region: 'South',
    baseShare: 0.072,
    growthFactor: 1.014,
    compositionBias: { cgst: 0.18, sgst: 0.24, igst: 0.49, cess: 0.09 },
  },
  {
    name: 'Uttar Pradesh',
    code: 'UP',
    region: 'North',
    baseShare: 0.064,
    growthFactor: 1.022,
    compositionBias: { cgst: 0.21, sgst: 0.28, igst: 0.43, cess: 0.08 },
  },
  {
    name: 'Haryana',
    code: 'HR',
    region: 'North',
    baseShare: 0.059,
    growthFactor: 1.017,
    compositionBias: { cgst: 0.16, sgst: 0.205, igst: 0.545, cess: 0.09 },
  },
  {
    name: 'Delhi',
    code: 'DL',
    region: 'North',
    baseShare: 0.044,
    growthFactor: 1.008,
    compositionBias: { cgst: 0.18, sgst: 0.225, igst: 0.535, cess: 0.06 },
  },
  {
    name: 'West Bengal',
    code: 'WB',
    region: 'East',
    baseShare: 0.043,
    growthFactor: 1.002,
    compositionBias: { cgst: 0.195, sgst: 0.26, igst: 0.465, cess: 0.08 },
  },
  {
    name: 'Telangana',
    code: 'TS',
    region: 'South',
    baseShare: 0.042,
    growthFactor: 1.026,
    compositionBias: { cgst: 0.19, sgst: 0.25, igst: 0.49, cess: 0.07 },
  },
  {
    name: 'Rajasthan',
    code: 'RJ',
    region: 'North',
    baseShare: 0.036,
    growthFactor: 1.011,
    compositionBias: { cgst: 0.205, sgst: 0.265, igst: 0.44, cess: 0.09 },
  },
  {
    name: 'Odisha',
    code: 'OD',
    region: 'East',
    baseShare: 0.032,
    growthFactor: 1.013,
    compositionBias: { cgst: 0.17, sgst: 0.22, igst: 0.47, cess: 0.14 },
  },
  {
    name: 'Madhya Pradesh',
    code: 'MP',
    region: 'Central',
    baseShare: 0.03,
    growthFactor: 1.009,
    compositionBias: { cgst: 0.2, sgst: 0.265, igst: 0.445, cess: 0.09 },
  },
  {
    name: 'Andhra Pradesh',
    code: 'AP',
    region: 'South',
    baseShare: 0.029,
    growthFactor: 1.015,
    compositionBias: { cgst: 0.185, sgst: 0.245, igst: 0.485, cess: 0.085 },
  },
  {
    name: 'Kerala',
    code: 'KL',
    region: 'South',
    baseShare: 0.024,
    growthFactor: 0.999,
    compositionBias: { cgst: 0.205, sgst: 0.27, igst: 0.455, cess: 0.07 },
  },
  {
    name: 'Other States & UTs',
    code: 'OT',
    region: 'Aggregate',
    baseShare: 0.187,
    growthFactor: 1.005,
    compositionBias: { cgst: 0.185, sgst: 0.24, igst: 0.495, cess: 0.08 },
  },
];

export const STATE_NAMES: string[] = [ALL_INDIA, ...STATES_META.map((s) => s.name)];

/**
 * Typical monthly seasonal index for Indian GST collections (Apr=0 ... Mar=11).
 * April reflects annual fiscal year-end reconciliations; Oct/Nov reflect festive demand.
 */
const SEASONAL_MULTIPLIERS = [
  1.135, // Apr (FY-end return reconciliation peak)
  0.975, // May
  0.96,  // Jun
  0.995, // Jul
  0.965, // Aug
  0.97,  // Sep
  1.055, // Oct (festive build-up)
  1.015, // Nov
  0.99,  // Dec
  1.02,  // Jan
  0.945, // Feb (28 days)
  1.045, // Mar (fiscal close push)
];

/**
 * Average monthly national baseline collection in ₹ crore by FY (illustrative demo data).
 */
const NATIONAL_MONTHLY_BASE: Record<FinancialYear, number> = {
  'FY 2019-20': 101800,
  'FY 2020-21': 94800,
  'FY 2021-22': 123900,
  'FY 2022-23': 150600,
  'FY 2023-24': 168200,
  'FY 2024-25': 184600,
  'FY 2025-26': 202800,
};

interface SeededAnomalyEvent {
  state: string | '*';
  fy: FinancialYear;
  monthIndex: number;
  multiplier: number;
  componentShock?: {
    igst?: number;
    cgst?: number;
    sgst?: number;
    cess?: number;
  };
}

/**
 * Realistic economic and filing shocks embedded deterministically
 * so statistical anomaly detectors surface interpretable signals.
 */
const SEEDED_EVENTS: SeededAnomalyEvent[] = [
  // Pandemic lockdown disruption
  { state: '*', fy: 'FY 2020-21', monthIndex: 0, multiplier: 0.34 },
  { state: '*', fy: 'FY 2020-21', monthIndex: 1, multiplier: 0.65 },
  { state: '*', fy: 'FY 2020-21', monthIndex: 2, multiplier: 0.91 },
  // FY 2021-22 post-lockdown rebound surge
  { state: '*', fy: 'FY 2021-22', monthIndex: 11, multiplier: 1.11 },
  // FY 2022-23 mid-year import IGST spike
  { state: 'Gujarat', fy: 'FY 2022-23', monthIndex: 6, multiplier: 1.24, componentShock: { igst: 1.32 } },
  // FY 2023-24 exceptional reconciliation wave
  { state: 'Maharashtra', fy: 'FY 2023-24', monthIndex: 0, multiplier: 1.19, componentShock: { igst: 1.26 } },
  { state: 'Odisha', fy: 'FY 2023-24', monthIndex: 8, multiplier: 0.77, componentShock: { cess: 0.62 } },
  // FY 2024-25 notable spikes and contractions
  { state: 'Karnataka', fy: 'FY 2024-25', monthIndex: 0, multiplier: 1.17, componentShock: { cgst: 1.22, sgst: 1.21 } },
  { state: 'Tamil Nadu', fy: 'FY 2024-25', monthIndex: 4, multiplier: 0.81, componentShock: { cess: 0.65 } },
  { state: 'Delhi', fy: 'FY 2024-25', monthIndex: 6, multiplier: 1.22, componentShock: { igst: 1.31 } },
  // FY 2025-26 signals worth investigating
  { state: 'Maharashtra', fy: 'FY 2025-26', monthIndex: 0, multiplier: 1.16, componentShock: { igst: 1.24 } },
  { state: 'Gujarat', fy: 'FY 2025-26', monthIndex: 3, multiplier: 0.79, componentShock: { igst: 0.71 } },
  { state: 'Uttar Pradesh', fy: 'FY 2025-26', monthIndex: 6, multiplier: 1.21, componentShock: { sgst: 1.25 } },
  { state: 'West Bengal', fy: 'FY 2025-26', monthIndex: 8, multiplier: 0.78, componentShock: { cgst: 0.75, sgst: 0.74 } },
  { state: 'Telangana', fy: 'FY 2025-26', monthIndex: 10, multiplier: 1.24, componentShock: { igst: 1.33 } },
  { state: 'Odisha', fy: 'FY 2025-26', monthIndex: 5, multiplier: 1.22, componentShock: { cess: 1.62 } },
  { state: 'Haryana', fy: 'FY 2025-26', monthIndex: 11, multiplier: 1.18, componentShock: { cess: 1.38 } },
  { state: 'Kerala', fy: 'FY 2025-26', monthIndex: 4, multiplier: 0.8, componentShock: { igst: 0.73 } },
];

function getCalendarPeriod(fy: FinancialYear, monthIndex: number): string {
  const startYear = parseInt(fy.slice(3, 7), 10);
  const year = monthIndex <= 8 ? startYear : startYear + 1;
  const calMonth = monthIndex <= 8 ? monthIndex + 4 : monthIndex - 8;
  return `${year}-${String(calMonth).padStart(2, '0')}`;
}

export function getMonthYearLabel(fy: FinancialYear, monthIndex: number): string {
  const startYear = parseInt(fy.slice(3, 7), 10);
  const year = monthIndex <= 8 ? startYear : startYear + 1;
  return `${FISCAL_MONTHS[monthIndex]} ${year}`;
}

function generateDataset(): MonthlyGstRecord[] {
  const rng = createSeededRandom(20260401);
  const stateRecords: MonthlyGstRecord[] = [];
  const stateYearMonthMap = new Map<string, number>();

  // 1. Generate granular state-level records
  for (let fyIdx = 0; fyIdx < FINANCIAL_YEARS.length; fyIdx++) {
    const fy = FINANCIAL_YEARS[fyIdx];
    const baseMonthly = NATIONAL_MONTHLY_BASE[fy];
    const prevFy = fyIdx > 0 ? FINANCIAL_YEARS[fyIdx - 1] : null;

    for (const st of STATES_META) {
      // Cumulative relative growth drift per state
      const relativeGrowth = Math.pow(st.growthFactor, fyIdx - 2);

      for (let m = 0; m < 12; m++) {
        const seasonal = SEASONAL_MULTIPLIERS[m];
        // Mild deterministic variance (±2.8%)
        const noise = 1 + (rng() - 0.5) * 0.056;
        let expectedMonthlyTotal = baseMonthly * st.baseShare * relativeGrowth * seasonal * noise;

        // Check seeded macro / state anomaly events
        let compShock: SeededAnomalyEvent['componentShock'] | undefined;
        for (const ev of SEEDED_EVENTS) {
          if (ev.fy === fy && ev.monthIndex === m && (ev.state === '*' || ev.state === st.name)) {
            expectedMonthlyTotal *= ev.multiplier;
            if (ev.componentShock) compShock = ev.componentShock;
          }
        }

        // Mild year-on-year IGST deepening across India
        const igstDrift = 1 + fyIdx * 0.006;
        const cWeight = st.compositionBias.cgst * (1 + (rng() - 0.5) * 0.06) * (compShock?.cgst ?? 1);
        const sWeight = st.compositionBias.sgst * (1 + (rng() - 0.5) * 0.06) * (compShock?.sgst ?? 1);
        const iWeight = st.compositionBias.igst * igstDrift * (1 + (rng() - 0.5) * 0.07) * (compShock?.igst ?? 1);
        const kWeight = st.compositionBias.cess * (1 + (rng() - 0.5) * 0.09) * (compShock?.cess ?? 1);

        const weightSum = cWeight + sWeight + iWeight + kWeight;
        const cgst = Math.round((expectedMonthlyTotal * cWeight) / weightSum);
        const sgst = Math.round((expectedMonthlyTotal * sWeight) / weightSum);
        const igst = Math.round((expectedMonthlyTotal * iWeight) / weightSum);
        const cess = Math.round((expectedMonthlyTotal * kWeight) / weightSum);
        const total = cgst + sgst + igst + cess;

        const key = `${st.name}|${fy}|${m}`;
        stateYearMonthMap.set(key, total);

        const prevKey = prevFy ? `${st.name}|${prevFy}|${m}` : null;
        const prevYearTotal = prevKey ? stateYearMonthMap.get(prevKey) ?? null : null;

        stateRecords.push({
          id: `${st.code}-${fy.slice(3, 7)}-${String(m).padStart(2, '0')}`,
          state: st.name,
          stateCode: st.code,
          financialYear: fy,
          monthIndex: m,
          monthLabel: getMonthYearLabel(fy, m),
          calendarPeriod: getCalendarPeriod(fy, m),
          cgst,
          sgst,
          igst,
          cess,
          total,
          prevYearTotal,
        });
      }
    }
  }

  // 2. Build exact All-India aggregate records by summing states per FY + month
  const allIndiaRecords: MonthlyGstRecord[] = [];
  const nationalMap = new Map<string, number>();

  for (let fyIdx = 0; fyIdx < FINANCIAL_YEARS.length; fyIdx++) {
    const fy = FINANCIAL_YEARS[fyIdx];
    const prevFy = fyIdx > 0 ? FINANCIAL_YEARS[fyIdx - 1] : null;

    for (let m = 0; m < 12; m++) {
      let cgst = 0;
      let sgst = 0;
      let igst = 0;
      let cess = 0;
      for (const r of stateRecords) {
        if (r.financialYear === fy && r.monthIndex === m) {
          cgst += r.cgst;
          sgst += r.sgst;
          igst += r.igst;
          cess += r.cess;
        }
      }
      const total = cgst + sgst + igst + cess;
      const key = `${fy}|${m}`;
      nationalMap.set(key, total);

      const prevYearTotal = prevFy ? nationalMap.get(`${prevFy}|${m}`) ?? null : null;

      allIndiaRecords.push({
        id: `IN-${fy.slice(3, 7)}-${String(m).padStart(2, '0')}`,
        state: ALL_INDIA,
        stateCode: 'IN',
        financialYear: fy,
        monthIndex: m,
        monthLabel: getMonthYearLabel(fy, m),
        calendarPeriod: getCalendarPeriod(fy, m),
        cgst,
        sgst,
        igst,
        cess,
        total,
        prevYearTotal,
      });
    }
  }

  return [...allIndiaRecords, ...stateRecords];
}

export const GST_DATASET: MonthlyGstRecord[] = generateDataset();

export const DATA_SOURCE_METADATA: DataSourceMetadata = {
  datasetName: 'TAXSCOPE Illustrative GST Collection Panel (FY 2019–20 to FY 2025–26)',
  status: 'DEMO DATA',
  sourceOrganisation: 'Illustrative synthetic dataset — structured after public Ministry of Finance / RBI reporting schemas',
  referencePublications: [
    'Ministry of Finance, PIB Monthly GST Revenue Press Releases (schema reference)',
    'Goods and Services Tax Network (GSTN) State-wise Collection Summaries',
    'Reserve Bank of India — State Finances: A Study of Budgets (fiscal framework)',
  ],
  coverage: 'All India aggregate + 14 major states & Other States/UTs · 7 Financial Years (84 months)',
  frequency: 'Monthly (Indian Fiscal Year: April to March)',
  lastUpdated: 'April 2026 (Demo Snapshot)',
  recordCount: GST_DATASET.length,
  limitations: [
    'All collection figures displayed in this workspace are deterministically simulated DEMO DATA for product demonstration and analytical testing.',
    'Do not cite these values as official Government of India, GSTN, or RBI revenue filings.',
    'District-level GST statistics are intentionally excluded because official monthly district-wise GST data are not publicly published.',
    'State-level IGST settlements and compensation cess adjustments follow simplified illustrative distributions.',
  ],
};
