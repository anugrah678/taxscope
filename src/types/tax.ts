export type TaxComponentKey = 'ALL' | 'CGST' | 'SGST' | 'IGST' | 'CESS';

export type IndividualTaxComponent = 'CGST' | 'SGST' | 'IGST' | 'CESS';

export type FinancialYear =
  | 'FY 2019-20'
  | 'FY 2020-21'
  | 'FY 2021-22'
  | 'FY 2022-23'
  | 'FY 2023-24'
  | 'FY 2024-25'
  | 'FY 2025-26';

export type AnomalySeverity = 'Low' | 'Medium' | 'High';

export type AnomalyMethod = 'Z-Score' | 'IQR' | 'Isolation Forest' | 'Composition Shift';

export type ForecastHorizon = 3 | 6 | 12;

export interface MonthlyGstRecord {
  id: string;
  state: string;
  stateCode: string;
  financialYear: FinancialYear;
  /** 0 = April ... 11 = March (Indian fiscal year ordering) */
  monthIndex: number;
  monthLabel: string;
  /** ISO calendar year-month string, e.g. "2025-04" */
  calendarPeriod: string;
  cgst: number; // ₹ crore
  sgst: number; // ₹ crore
  igst: number; // ₹ crore
  cess: number; // ₹ crore
  total: number; // ₹ crore
  /** Previous year comparable collection (₹ crore), null for base year */
  prevYearTotal: number | null;
}

export interface StateMeta {
  name: string;
  code: string;
  region: 'West' | 'South' | 'North' | 'East' | 'Central' | 'Aggregate';
  baseShare: number;
  growthFactor: number;
  compositionBias: {
    cgst: number;
    sgst: number;
    igst: number;
    cess: number;
  };
}

export interface FilterState {
  state: string; // 'All India' or specific state name
  financialYear: FinancialYear;
  taxComponent: TaxComponentKey;
  /** Inclusive month indices in fiscal year order (0=Apr, 11=Mar) */
  monthStart: number;
  monthEnd: number;
}

export interface OverviewMetrics {
  totalCollection: number;
  previousPeriodTotal: number | null;
  yoyGrowthPct: number | null;
  avgMonthlyCollection: number;
  highestMonth: {
    label: string;
    calendarPeriod: string;
    value: number;
    prevValue: number | null;
    growthPct: number | null;
  } | null;
  lowestMonth: {
    label: string;
    calendarPeriod: string;
    value: number;
  } | null;
  monthCount: number;
  anomalyCount: number;
  highSeverityAnomalyCount: number;
  effectiveRangeLabel: string;
}

export interface TaxCompositionItem {
  component: IndividualTaxComponent;
  label: string;
  fullName: string;
  value: number;
  previousValue: number | null;
  sharePct: number;
  previousSharePct: number | null;
  yoyGrowthPct: number | null;
  color: string;
}

export interface StateContributionItem {
  state: string;
  stateCode: string;
  region: StateMeta['region'];
  value: number;
  sharePct: number;
  prevValue: number | null;
  yoyGrowthPct: number | null;
}

export interface DetectedAnomaly {
  id: string;
  state: string;
  financialYear: FinancialYear;
  monthIndex: number;
  monthLabel: string;
  calendarPeriod: string;
  component: IndividualTaxComponent | 'TOTAL';
  actualValue: number;
  expectedValue: number;
  deviationAmount: number;
  deviationPct: number;
  zScore: number;
  iqrDistance: number;
  isolationScore: number; // 0..1, higher = more anomalous
  severity: AnomalySeverity;
  direction: 'Spike' | 'Drop' | 'Shift';
  methodsTriggered: AnomalyMethod[];
  reason: string;
  historicalSeries: Array<{
    period: string;
    label: string;
    actual: number;
    expected: number;
    isTarget: boolean;
  }>;
  statsContext: {
    mean: number;
    stdDev: number;
    median: number;
    q1: number;
    q3: number;
    iqr: number;
    sampleSize: number;
    shareOfTotalPct?: number;
    expectedSharePct?: number;
  };
}

export interface ForecastPoint {
  period: string;
  label: string;
  actual: number | null;
  predicted: number | null;
  baseline: number | null;
  lower95: number | null;
  upper95: number | null;
  isForecast: boolean;
}

export interface ModelEvaluation {
  modelName: string;
  baselineName: string;
  holdoutMonths: number;
  mae: number;
  rmse: number;
  mape: number | null;
  baselineMae: number;
  baselineRmse: number;
  baselineMape: number | null;
  improvementOverBaselinePct: number | null;
}

export interface ForecastResult {
  points: ForecastPoint[];
  horizon: ForecastHorizon;
  predictedTotal: number;
  comparableHistoricalTotal: number;
  expectedGrowthPct: number | null;
  evaluation: ModelEvaluation;
  canForecast: boolean;
  reasonIfUnavailable?: string;
}

export interface AnalyticalInsight {
  id: string;
  category: 'Growth' | 'Composition' | 'Seasonality' | 'Regional' | 'Anomaly';
  headline: string;
  explanation: string;
  metricLabel: string;
  metricValue: string;
  period: string;
  tone: 'positive' | 'neutral' | 'warning';
}

export interface DataSourceMetadata {
  datasetName: string;
  status: 'DEMO DATA';
  sourceOrganisation: string;
  referencePublications: string[];
  coverage: string;
  frequency: string;
  lastUpdated: string;
  recordCount: number;
  limitations: string[];
}
