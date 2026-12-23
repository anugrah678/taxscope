import type {
  FinancialYear,
  FilterState,
  IndividualTaxComponent,
  MonthlyGstRecord,
  OverviewMetrics,
  StateContributionItem,
  TaxComponentKey,
  TaxCompositionItem,
} from '../types/tax';
import {
  ALL_INDIA,
  FINANCIAL_YEARS,
  FISCAL_MONTHS,
  GST_DATASET,
  STATES_META,
} from '../data/gstDataset';
import { formatRangeLabel } from './formatters';

export const COMPONENT_META: Record<
  IndividualTaxComponent,
  { label: string; fullName: string; color: string }
> = {
  CGST: {
    label: 'CGST',
    fullName: 'Central Goods & Services Tax',
    color: '#315CF5',
  },
  SGST: {
    label: 'SGST',
    fullName: 'State Goods & Services Tax',
    color: '#176B50',
  },
  IGST: {
    label: 'IGST',
    fullName: 'Integrated GST (incl. imports)',
    color: '#202522',
  },
  CESS: {
    label: 'Cess',
    fullName: 'GST Compensation Cess',
    color: '#D77A43',
  },
};

export function getComponentValue(record: MonthlyGstRecord, component: TaxComponentKey): number {
  switch (component) {
    case 'CGST':
      return record.cgst;
    case 'SGST':
      return record.sgst;
    case 'IGST':
      return record.igst;
    case 'CESS':
      return record.cess;
    case 'ALL':
    default:
      return record.total;
  }
}

export function getPreviousFinancialYear(fy: FinancialYear): FinancialYear | null {
  const idx = FINANCIAL_YEARS.indexOf(fy);
  return idx > 0 ? FINANCIAL_YEARS[idx - 1] : null;
}

export function getFilteredRecords(filters: FilterState, dataset: MonthlyGstRecord[] = GST_DATASET): MonthlyGstRecord[] {
  return dataset
    .filter(
      (r) =>
        r.state === filters.state &&
        r.financialYear === filters.financialYear &&
        r.monthIndex >= filters.monthStart &&
        r.monthIndex <= filters.monthEnd
    )
    .sort((a, b) => a.monthIndex - b.monthIndex);
}

export function getComparisonRecords(
  filters: FilterState,
  dataset: MonthlyGstRecord[] = GST_DATASET
): MonthlyGstRecord[] {
  const prevFy = getPreviousFinancialYear(filters.financialYear);
  if (!prevFy) return [];
  return dataset
    .filter(
      (r) =>
        r.state === filters.state &&
        r.financialYear === prevFy &&
        r.monthIndex >= filters.monthStart &&
        r.monthIndex <= filters.monthEnd
    )
    .sort((a, b) => a.monthIndex - b.monthIndex);
}

export function getStateHistoricalSeries(
  state: string,
  dataset: MonthlyGstRecord[] = GST_DATASET
): MonthlyGstRecord[] {
  return dataset
    .filter((r) => r.state === state)
    .sort((a, b) => a.calendarPeriod.localeCompare(b.calendarPeriod));
}

export function computeOverviewMetrics(
  filters: FilterState,
  anomalyCount: number,
  highSeverityAnomalyCount: number,
  dataset: MonthlyGstRecord[] = GST_DATASET
): OverviewMetrics {
  const current = getFilteredRecords(filters, dataset);
  const previous = getComparisonRecords(filters, dataset);

  const totalCollection = current.reduce(
    (sum, r) => sum + getComponentValue(r, filters.taxComponent),
    0
  );

  const previousPeriodTotal =
    previous.length > 0
      ? previous.reduce((sum, r) => sum + getComponentValue(r, filters.taxComponent), 0)
      : null;

  const yoyGrowthPct =
    previousPeriodTotal && previousPeriodTotal > 0
      ? ((totalCollection - previousPeriodTotal) / previousPeriodTotal) * 100
      : null;

  const avgMonthlyCollection = current.length > 0 ? totalCollection / current.length : 0;

  let highestMonth: OverviewMetrics['highestMonth'] = null;
  let lowestMonth: OverviewMetrics['lowestMonth'] = null;

  for (const r of current) {
    const val = getComponentValue(r, filters.taxComponent);
    const prevRec = previous.find((p) => p.monthIndex === r.monthIndex);
    const prevVal = prevRec ? getComponentValue(prevRec, filters.taxComponent) : null;
    const growthPct = prevVal && prevVal > 0 ? ((val - prevVal) / prevVal) * 100 : null;

    if (!highestMonth || val > highestMonth.value) {
      highestMonth = {
        label: r.monthLabel,
        calendarPeriod: r.calendarPeriod,
        value: val,
        prevValue: prevVal,
        growthPct,
      };
    }

    if (!lowestMonth || val < lowestMonth.value) {
      lowestMonth = {
        label: r.monthLabel,
        calendarPeriod: r.calendarPeriod,
        value: val,
      };
    }
  }

  return {
    totalCollection,
    previousPeriodTotal,
    yoyGrowthPct,
    avgMonthlyCollection,
    highestMonth,
    lowestMonth,
    monthCount: current.length,
    anomalyCount,
    highSeverityAnomalyCount,
    effectiveRangeLabel: formatRangeLabel(filters.monthStart, filters.monthEnd, FISCAL_MONTHS),
  };
}

export interface MonthlyChartDatum {
  monthIndex: number;
  month: string;
  monthLabel: string;
  calendarPeriod: string;
  current: number;
  previous: number | null;
  yoyPct: number | null;
  cgst: number;
  sgst: number;
  igst: number;
  cess: number;
  avgLine: number;
}

export function buildMonthlyTrendData(
  filters: FilterState,
  dataset: MonthlyGstRecord[] = GST_DATASET
): MonthlyChartDatum[] {
  const current = getFilteredRecords(filters, dataset);
  const previous = getComparisonRecords(filters, dataset);

  const avg =
    current.length > 0
      ? current.reduce((s, r) => s + getComponentValue(r, filters.taxComponent), 0) / current.length
      : 0;

  return current.map((r) => {
    const prevRec = previous.find((p) => p.monthIndex === r.monthIndex);
    const curVal = getComponentValue(r, filters.taxComponent);
    const prevVal = prevRec ? getComponentValue(prevRec, filters.taxComponent) : null;
    const yoyPct = prevVal && prevVal > 0 ? ((curVal - prevVal) / prevVal) * 100 : null;

    return {
      monthIndex: r.monthIndex,
      month: FISCAL_MONTHS[r.monthIndex],
      monthLabel: r.monthLabel,
      calendarPeriod: r.calendarPeriod,
      current: curVal,
      previous: prevVal,
      yoyPct,
      cgst: r.cgst,
      sgst: r.sgst,
      igst: r.igst,
      cess: r.cess,
      avgLine: Math.round(avg),
    };
  });
}

export interface YearlyChartDatum {
  financialYear: FinancialYear;
  shortYear: string;
  current: number;
  previous: number | null;
  yoyPct: number | null;
  isSelected: boolean;
}

export function buildYearlyTrendData(
  filters: FilterState,
  dataset: MonthlyGstRecord[] = GST_DATASET
): YearlyChartDatum[] {
  const totals = FINANCIAL_YEARS.map((fy) => {
    const rows = dataset.filter(
      (r) =>
        r.state === filters.state &&
        r.financialYear === fy &&
        r.monthIndex >= filters.monthStart &&
        r.monthIndex <= filters.monthEnd
    );
    const sum = rows.reduce((acc, r) => acc + getComponentValue(r, filters.taxComponent), 0);
    return { fy, sum };
  });

  return totals.map((item, idx) => {
    const prev = idx > 0 ? totals[idx - 1].sum : null;
    const yoyPct = prev && prev > 0 ? ((item.sum - prev) / prev) * 100 : null;
    return {
      financialYear: item.fy,
      shortYear: item.fy.replace('FY ', ''),
      current: item.sum,
      previous: prev,
      yoyPct,
      isSelected: item.fy === filters.financialYear,
    };
  });
}

export function computeTaxComposition(
  filters: FilterState,
  dataset: MonthlyGstRecord[] = GST_DATASET
): TaxCompositionItem[] {
  const current = getFilteredRecords(filters, dataset);
  const previous = getComparisonRecords(filters, dataset);

  const curTotal = current.reduce((s, r) => s + r.total, 0);
  const prevTotal = previous.length > 0 ? previous.reduce((s, r) => s + r.total, 0) : null;

  const components: IndividualTaxComponent[] = ['IGST', 'SGST', 'CGST', 'CESS'];

  return components.map((comp) => {
    const value = current.reduce((s, r) => s + getComponentValue(r, comp), 0);
    const prevValue =
      previous.length > 0 ? previous.reduce((s, r) => s + getComponentValue(r, comp), 0) : null;
    const sharePct = curTotal > 0 ? (value / curTotal) * 100 : 0;
    const previousSharePct = prevTotal && prevTotal > 0 && prevValue !== null ? (prevValue / prevTotal) * 100 : null;
    const yoyGrowthPct = prevValue && prevValue > 0 ? ((value - prevValue) / prevValue) * 100 : null;

    return {
      component: comp,
      label: COMPONENT_META[comp].label,
      fullName: COMPONENT_META[comp].fullName,
      value,
      previousValue: prevValue,
      sharePct,
      previousSharePct,
      yoyGrowthPct,
      color: COMPONENT_META[comp].color,
    };
  });
}

export function computeStateContributions(
  financialYear: FinancialYear,
  taxComponent: TaxComponentKey,
  monthStart: number,
  monthEnd: number,
  dataset: MonthlyGstRecord[] = GST_DATASET
): StateContributionItem[] {
  const prevFy = getPreviousFinancialYear(financialYear);

  const items = STATES_META.filter((st) => st.name !== 'Other States & UTs').map((st) => {
    const curRows = dataset.filter(
      (r) =>
        r.state === st.name &&
        r.financialYear === financialYear &&
        r.monthIndex >= monthStart &&
        r.monthIndex <= monthEnd
    );
    const value = curRows.reduce((s, r) => s + getComponentValue(r, taxComponent), 0);

    let prevValue: number | null = null;
    if (prevFy) {
      const prevRows = dataset.filter(
        (r) =>
          r.state === st.name &&
          r.financialYear === prevFy &&
          r.monthIndex >= monthStart &&
          r.monthIndex <= monthEnd
      );
      prevValue = prevRows.reduce((s, r) => s + getComponentValue(r, taxComponent), 0);
    }

    const yoyGrowthPct = prevValue && prevValue > 0 ? ((value - prevValue) / prevValue) * 100 : null;

    return {
      state: st.name,
      stateCode: st.code,
      region: st.region,
      value,
      prevValue,
      yoyGrowthPct,
    };
  });

  // Compute exact national total for share percentages
  const allIndiaRows = dataset.filter(
    (r) =>
      r.state === ALL_INDIA &&
      r.financialYear === financialYear &&
      r.monthIndex >= monthStart &&
      r.monthIndex <= monthEnd
  );
  const nationalTotal = allIndiaRows.reduce((s, r) => s + getComponentValue(r, taxComponent), 0);

  return items
    .map((item) => ({
      ...item,
      sharePct: nationalTotal > 0 ? (item.value / nationalTotal) * 100 : 0,
    }))
    .sort((a, b) => b.value - a.value);
}
