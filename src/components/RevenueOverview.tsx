import React, { useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import type { FilterState, OverviewMetrics } from '../types/tax';
import { getPreviousFinancialYear } from '../lib/analytics';
import { formatCrore, formatPercent } from '../lib/formatters';

interface RevenueOverviewProps {
  metrics: OverviewMetrics;
  filters: FilterState;
  onInspectAnomalies: () => void;
}

export const RevenueOverview: React.FC<RevenueOverviewProps> = ({
  metrics,
  filters,
  onInspectAnomalies,
}) => {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const prevFy = getPreviousFinancialYear(filters.financialYear);

  const growthPositive = (metrics.yoyGrowthPct ?? 0) >= 0;
  const compName = filters.taxComponent === 'ALL' ? 'Total GST' : filters.taxComponent;

  const hoverContext: Record<string, { title: string; detail: string }> = {
    total: {
      title: 'Cumulative Basis',
      detail: `Sum of ${metrics.monthCount} fiscal month${metrics.monthCount === 1 ? '' : 's'} (${metrics.effectiveRangeLabel}) for ${filters.state}. Monthly mean run-rate: ${formatCrore(metrics.avgMonthlyCollection, true)}.`,
    },
    growth: {
      title: 'Period Comparison',
      detail:
        metrics.previousPeriodTotal !== null && prevFy
          ? `Compared with ${formatCrore(metrics.previousPeriodTotal, true)} in ${prevFy} over the identical month range. Net absolute delta: ${metrics.totalCollection - metrics.previousPeriodTotal >= 0 ? '+' : '−'}${formatCrore(Math.abs(metrics.totalCollection - metrics.previousPeriodTotal), true)}.`
          : `${filters.financialYear} is the base year in this dataset; no prior-year comparative baseline is available.`,
    },
    peak: {
      title: 'Seasonal Peak Spread',
      detail: metrics.highestMonth
        ? `Peak month (${metrics.highestMonth.label}) stood ${
            metrics.avgMonthlyCollection > 0
              ? formatPercent(
                  ((metrics.highestMonth.value - metrics.avgMonthlyCollection) /
                    metrics.avgMonthlyCollection) *
                    100,
                  true
                )
              : 'N/A'
          } relative to the period average (${formatCrore(metrics.avgMonthlyCollection, true)}).`
        : 'No collection records match the active range.',
    },
    anomalies: {
      title: 'Detection Consensus',
      detail: `${metrics.highSeverityAnomalyCount} high-severity signal${
        metrics.highSeverityAnomalyCount === 1 ? '' : 's'
      } flagged via Z-Score, 1.5× IQR fence, Isolation Forest, or tax composition shift. Statistical signals do not imply wrongdoing.`,
    },
  };

  return (
    <section id="overview" className="bg-[#F5F3EE] rule-b scroll-mt-20">
      <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12 py-16 lg:py-24">
        {/* Section header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-10 rule-b">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#85877F]">
              01 — Snapshot
            </span>
            <h2 className="font-editorial mt-2 text-[clamp(2.1rem,3.6vw,3.3rem)] font-normal tracking-[-0.02em] leading-[1.08] text-[#202522]">
              Revenue at a glance.
            </h2>
          </div>
          <p className="text-[13px] text-[#5C5E57] md:text-right max-w-[340px]">
            {filters.state} · {filters.financialYear} · {compName} ({metrics.effectiveRangeLabel})
          </p>
        </div>

        {/* Asymmetric Editorial Composition */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-0 pt-10">
          {/* Primary Monumental Metric */}
          <div
            onMouseEnter={() => setHoveredKey('total')}
            onMouseLeave={() => setHoveredKey(null)}
            className="lg:col-span-6 lg:pr-12 lg:rule-r flex flex-col justify-between transition-colors group"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#5C5E57]">
                  Total GST Collection ({compName})
                </span>
                <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#85877F]">
                  INR Crores
                </span>
              </div>

              <div className="font-editorial mt-5 text-[clamp(3.2rem,6vw,5.4rem)] font-normal leading-[0.98] tracking-[-0.03em] text-[#202522] tabular-nums">
                {formatCrore(metrics.totalCollection, true)}
              </div>

              <p className="mt-2 font-mono text-[13px] text-[#85877F] tabular-nums">
                Exact: {formatCrore(metrics.totalCollection, false)}
              </p>
            </div>

            <div className="mt-8 pt-5 rule-t flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-[13px]">
                {metrics.yoyGrowthPct !== null ? (
                  <>
                    <span
                      className={`inline-flex items-center gap-1 font-medium tabular-nums ${
                        growthPositive ? 'text-[#176B50]' : 'text-[#D77A43]'
                      }`}
                    >
                      {growthPositive ? (
                        <ArrowUpRight className="h-4 w-4" />
                      ) : (
                        <ArrowDownRight className="h-4 w-4" />
                      )}
                      {formatPercent(metrics.yoyGrowthPct)}
                    </span>
                    <span className="text-[#5C5E57]">
                      vs {prevFy} ({formatCrore(metrics.previousPeriodTotal ?? 0, true)})
                    </span>
                  </>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[#85877F]">
                    <Minus className="h-4 w-4" />
                    Base year in dataset
                  </span>
                )}
              </div>
              <span className="text-[12px] text-[#85877F] tabular-nums">
                Avg {formatCrore(metrics.avgMonthlyCollection, true)} / mo
              </span>
            </div>
          </div>

          {/* Right Editorial Ledger — 3 Distinct Supporting Metrics */}
          <div className="lg:col-span-6 lg:pl-12 flex flex-col justify-between divide-y divide-[#202522]/14">
            {/* YoY Revenue Growth */}
            <div
              onMouseEnter={() => setHoveredKey('growth')}
              onMouseLeave={() => setHoveredKey(null)}
              className="pb-7 flex flex-col sm:flex-row sm:items-baseline justify-between gap-3 transition-colors hover:bg-[#ECE9E1]/35 -mx-3 px-3 pt-2"
            >
              <div>
                <p className="text-[11px] font-mono uppercase tracking-[0.15em] text-[#5C5E57]">
                  Year-on-Year Growth
                </p>
                <p className="mt-1 text-[13px] text-[#85877F]">
                  {prevFy
                    ? `Change relative to identical ${metrics.effectiveRangeLabel.toLowerCase()} in ${prevFy}`
                    : 'No earlier financial year loaded for comparison'}
                </p>
              </div>
              <div className="text-left sm:text-right shrink-0">
                <div
                  className={`font-editorial text-[2.4rem] leading-none tabular-nums ${
                    metrics.yoyGrowthPct === null
                      ? 'text-[#85877F]'
                      : growthPositive
                      ? 'text-[#176B50]'
                      : 'text-[#D77A43]'
                  }`}
                >
                  {formatPercent(metrics.yoyGrowthPct)}
                </div>
                <span className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-mono uppercase tracking-[0.1em] text-[#85877F]">
                  {metrics.yoyGrowthPct === null
                    ? 'Baseline'
                    : growthPositive
                    ? 'Expansion'
                    : 'Contraction'}
                </span>
              </div>
            </div>

            {/* Highest Collection Month */}
            <div
              onMouseEnter={() => setHoveredKey('peak')}
              onMouseLeave={() => setHoveredKey(null)}
              className="py-7 flex flex-col sm:flex-row sm:items-baseline justify-between gap-3 transition-colors hover:bg-[#ECE9E1]/35 -mx-3 px-3"
            >
              <div>
                <p className="text-[11px] font-mono uppercase tracking-[0.15em] text-[#5C5E57]">
                  Highest Collection Month
                </p>
                <p className="mt-1 text-[13px] text-[#85877F]">
                  {metrics.highestMonth
                    ? `${metrics.highestMonth.label}${
                        metrics.highestMonth.growthPct !== null
                          ? ` · ${formatPercent(metrics.highestMonth.growthPct)} vs same month prior year`
                          : ''
                      }`
                    : 'No data'}
                </p>
              </div>
              <div className="text-left sm:text-right shrink-0">
                <div className="font-editorial text-[2.4rem] leading-none text-[#202522] tabular-nums">
                  {metrics.highestMonth ? formatCrore(metrics.highestMonth.value, true) : '—'}
                </div>
                <span className="mt-1.5 block text-[11px] font-mono uppercase tracking-[0.1em] text-[#315CF5]">
                  {metrics.highestMonth ? metrics.highestMonth.label : '—'}
                </span>
              </div>
            </div>

            {/* Detected Anomalies */}
            <div
              onMouseEnter={() => setHoveredKey('anomalies')}
              onMouseLeave={() => setHoveredKey(null)}
              className="pt-7 pb-2 flex flex-col sm:flex-row sm:items-baseline justify-between gap-3 transition-colors hover:bg-[#ECE9E1]/35 -mx-3 px-3"
            >
              <div>
                <p className="text-[11px] font-mono uppercase tracking-[0.15em] text-[#5C5E57]">
                  Detected Anomalies
                </p>
                <p className="mt-1 text-[13px] text-[#85877F]">
                  {metrics.anomalyCount > 0
                    ? `${metrics.highSeverityAnomalyCount} high severity · Z-score, IQR & Isolation Forest`
                    : 'All observations fall within expected statistical bounds'}
                </p>
                <button
                  type="button"
                  onClick={onInspectAnomalies}
                  className="mt-2 inline-flex items-center gap-1 text-[12px] font-medium text-[#315CF5] hover:underline underline-offset-4 cursor-pointer"
                >
                  Inspect signals →
                </button>
              </div>
              <div className="text-left sm:text-right shrink-0">
                <div
                  className={`font-editorial text-[2.4rem] leading-none tabular-nums ${
                    metrics.highSeverityAnomalyCount > 0 ? 'text-[#D77A43]' : 'text-[#202522]'
                  }`}
                >
                  {metrics.anomalyCount}
                </div>
                <span className="mt-1.5 block text-[11px] font-mono uppercase tracking-[0.1em] text-[#85877F]">
                  Signals flagged
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Dynamic hover context strip */}
        <div className="mt-8 pt-4 rule-t min-h-[42px] flex items-center gap-3 text-[12px]">
          <span className="font-mono uppercase tracking-[0.14em] text-[#315CF5] shrink-0">
            {hoveredKey ? hoverContext[hoveredKey].title : 'Tip'}
          </span>
          <span className="text-[#5C5E57]">
            {hoveredKey
              ? hoverContext[hoveredKey].detail
              : 'Hover over any metric above to reveal calculation basis, historical baseline, and statistical context.'}
          </span>
        </div>
      </div>
    </section>
  );
};
