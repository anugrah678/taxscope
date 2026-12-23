import type {
  AnalyticalInsight,
  DetectedAnomaly,
  FilterState,
  OverviewMetrics,
  StateContributionItem,
  TaxCompositionItem,
} from '../types/tax';
import { ALL_INDIA, FISCAL_MONTHS, GST_DATASET } from '../data/gstDataset';
import { getComponentValue, getPreviousFinancialYear } from './analytics';
import { formatCrore, formatPercent } from './formatters';

export function generateInsights(
  filters: FilterState,
  overview: OverviewMetrics,
  composition: TaxCompositionItem[],
  stateContributions: StateContributionItem[],
  anomalies: DetectedAnomaly[]
): AnalyticalInsight[] {
  const insights: AnalyticalInsight[] = [];
  const prevFy = getPreviousFinancialYear(filters.financialYear);

  // 1. YoY momentum insight
  if (overview.yoyGrowthPct !== null && overview.previousPeriodTotal !== null && prevFy) {
    const absChange = overview.totalCollection - overview.previousPeriodTotal;
    const isUp = absChange >= 0;
    const compLabel = filters.taxComponent === 'ALL' ? 'total GST' : filters.taxComponent;
    insights.push({
      id: 'yoy-momentum',
      category: 'Growth',
      headline: isUp
        ? `${filters.state} expanded ${compLabel} collections by ${formatPercent(overview.yoyGrowthPct, false)}`
        : `${filters.state} saw ${compLabel} contract by ${formatPercent(overview.yoyGrowthPct, false)}`,
      explanation: `Collections moved from ${formatCrore(
        overview.previousPeriodTotal,
        true
      )} in ${prevFy} to ${formatCrore(overview.totalCollection, true)} across ${overview.effectiveRangeLabel.toLowerCase()}, a net change of ${
        absChange >= 0 ? '+' : '−'
      }${formatCrore(Math.abs(absChange), true)}.`,
      metricLabel: 'YoY Delta',
      metricValue: formatPercent(overview.yoyGrowthPct, true),
      period: `${filters.financialYear} vs ${prevFy}`,
      tone: isUp ? 'positive' : 'warning',
    });
  } else {
    insights.push({
      id: 'base-period-scale',
      category: 'Growth',
      headline: `Baseline scale reached ${formatCrore(overview.totalCollection, true)}`,
      explanation: `${filters.financialYear} is the earliest year in the loaded dataset, establishing an average monthly run-rate of ${formatCrore(
        overview.avgMonthlyCollection,
        true
      )} for ${filters.state}.`,
      metricLabel: 'Monthly Avg',
      metricValue: formatCrore(overview.avgMonthlyCollection, true),
      period: `${filters.financialYear} · ${overview.effectiveRangeLabel}`,
      tone: 'neutral',
    });
  }

  // 2. Tax composition driver insight
  const sortedComp = [...composition].sort((a, b) => b.value - a.value);
  const topShare = sortedComp[0];
  const deltaGrowers = composition.filter((c) => c.previousValue !== null && c.yoyGrowthPct !== null);
  if (deltaGrowers.length > 0 && overview.previousPeriodTotal !== null) {
    const totalAbsGrowth = composition.reduce(
      (s, c) => s + (c.previousValue !== null ? c.value - c.previousValue : 0),
      0
    );
    const topDriver = [...deltaGrowers].sort(
      (a, b) => Math.abs(b.value - (b.previousValue ?? 0)) - Math.abs(a.value - (a.previousValue ?? 0))
    )[0];
    const driverDelta = topDriver.value - (topDriver.previousValue ?? 0);
    const shareOfGrowth =
      Math.abs(totalAbsGrowth) > 10 ? (driverDelta / totalAbsGrowth) * 100 : null;

    insights.push({
      id: 'component-driver',
      category: 'Composition',
      headline: `${topDriver.label} drove the largest shift in the revenue mix`,
      explanation:
        shareOfGrowth !== null && shareOfGrowth > 0 && shareOfGrowth <= 150
          ? `${topDriver.label} changed by ${driverDelta >= 0 ? '+' : '−'}${formatCrore(
              Math.abs(driverDelta),
              true
            )} (${formatPercent(topDriver.yoyGrowthPct, true)}), accounting for ${shareOfGrowth.toFixed(
              1
            )}% of the net collection movement.`
          : `${topDriver.label} holds ${topDriver.sharePct.toFixed(1)}% of total revenue and shifted ${formatPercent(
              topDriver.yoyGrowthPct,
              true
            )} compared with ${prevFy}.`,
      metricLabel: `${topDriver.label} Share`,
      metricValue: `${topDriver.sharePct.toFixed(1)}%`,
      period: filters.financialYear,
      tone: driverDelta >= 0 ? 'positive' : 'warning',
    });
  } else if (topShare) {
    insights.push({
      id: 'component-share',
      category: 'Composition',
      headline: `${topShare.label} anchored ${topShare.sharePct.toFixed(1)}% of total revenue`,
      explanation: `${topShare.fullName} generated ${formatCrore(
        topShare.value,
        true
      )}, remaining the primary structural component for ${filters.state}.`,
      metricLabel: `${topShare.label} Total`,
      metricValue: formatCrore(topShare.value, true),
      period: filters.financialYear,
      tone: 'neutral',
    });
  }

  // 3. Peak / seasonal spread insight
  if (overview.highestMonth && overview.lowestMonth && overview.monthCount > 1) {
    const spreadPct =
      overview.avgMonthlyCollection > 0
        ? ((overview.highestMonth.value - overview.avgMonthlyCollection) / overview.avgMonthlyCollection) * 100
        : 0;
    const peakToTroughRatio =
      overview.lowestMonth.value > 0 ? overview.highestMonth.value / overview.lowestMonth.value : 1;

    insights.push({
      id: 'seasonal-peak',
      category: 'Seasonality',
      headline: `${overview.highestMonth.label} peaked ${spreadPct.toFixed(1)}% above the monthly average`,
      explanation: `The highest-to-lowest collection span reached ${peakToTroughRatio.toFixed(
        2
      )}× between ${overview.highestMonth.label} (${formatCrore(
        overview.highestMonth.value,
        true
      )}) and ${overview.lowestMonth.label} (${formatCrore(overview.lowestMonth.value, true)}).`,
      metricLabel: 'Peak / Mean',
      metricValue: `+${spreadPct.toFixed(1)}%`,
      period: `${FISCAL_MONTHS[filters.monthStart]}–${FISCAL_MONTHS[filters.monthEnd]} ${filters.financialYear.replace('FY ', '')}`,
      tone: 'neutral',
    });
  }

  // 4. Regional comparison OR anomaly signal insight
  if (filters.state === ALL_INDIA) {
    const withGrowth = stateContributions.filter((s) => s.yoyGrowthPct !== null);
    if (withGrowth.length > 0) {
      const fastest = [...withGrowth].sort((a, b) => (b.yoyGrowthPct ?? -999) - (a.yoyGrowthPct ?? -999))[0];
      const natGrowth = overview.yoyGrowthPct ?? 0;
      const spreadBps = ((fastest.yoyGrowthPct ?? 0) - natGrowth) * 100;
      insights.push({
        id: 'regional-leader',
        category: 'Regional',
        headline: `${fastest.state} outpaced the national growth average`,
        explanation: `With ${formatPercent(fastest.yoyGrowthPct, true)} YoY growth (${Math.abs(
          spreadBps
        ).toFixed(0)} bps ${spreadBps >= 0 ? 'above' : 'below'} All India), ${fastest.state} contributed ${fastest.sharePct.toFixed(
          1
        )}% of national collections.`,
        metricLabel: `${fastest.stateCode} Growth`,
        metricValue: formatPercent(fastest.yoyGrowthPct, true),
        period: filters.financialYear,
        tone: 'positive',
      });
    }
  } else {
    // Compare selected state vs All India in the same FY and range
    const natCur = GST_DATASET.filter(
      (r) =>
        r.state === ALL_INDIA &&
        r.financialYear === filters.financialYear &&
        r.monthIndex >= filters.monthStart &&
        r.monthIndex <= filters.monthEnd
    ).reduce((s, r) => s + getComponentValue(r, filters.taxComponent), 0);

    const shareOfNat = natCur > 0 ? (overview.totalCollection / natCur) * 100 : 0;
    const natPrev = prevFy
      ? GST_DATASET.filter(
          (r) =>
            r.state === ALL_INDIA &&
            r.financialYear === prevFy &&
            r.monthIndex >= filters.monthStart &&
            r.monthIndex <= filters.monthEnd
        ).reduce((s, r) => s + getComponentValue(r, filters.taxComponent), 0)
      : 0;
    const natGrowth = natPrev > 0 ? ((natCur - natPrev) / natPrev) * 100 : null;

    if (natGrowth !== null && overview.yoyGrowthPct !== null) {
      const diff = overview.yoyGrowthPct - natGrowth;
      insights.push({
        id: 'state-vs-national',
        category: 'Regional',
        headline: `${filters.state} grew ${Math.abs(diff).toFixed(1)} pp ${
          diff >= 0 ? 'faster' : 'slower'
        } than All India`,
        explanation: `${filters.state} accounted for ${shareOfNat.toFixed(
          2
        )}% of India's filtered GST pool while the national average grew ${formatPercent(natGrowth, true)}.`,
        metricLabel: 'National Share',
        metricValue: `${shareOfNat.toFixed(1)}%`,
        period: filters.financialYear,
        tone: diff >= 0 ? 'positive' : 'warning',
      });
    } else if (anomalies.length > 0) {
      const top = anomalies[0];
      insights.push({
        id: 'anomaly-highlight',
        category: 'Anomaly',
        headline: `${anomalies.length} statistical signal${anomalies.length === 1 ? '' : 's'} flagged for review`,
        explanation: `The strongest deviation occurred in ${top.monthLabel} (${formatPercent(
          top.deviationPct,
          true
        )} vs baseline), warranting routine analytical review.`,
        metricLabel: 'Peak Z-Score',
        metricValue: `${top.zScore >= 0 ? '+' : ''}${top.zScore.toFixed(2)}`,
        period: top.monthLabel,
        tone: 'warning',
      });
    }
  }

  return insights.slice(0, 4);
}
