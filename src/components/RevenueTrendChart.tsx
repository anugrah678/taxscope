import React, { useState } from 'react';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, Eye, EyeOff } from 'lucide-react';
import type {
  FinancialYear,
  FilterState,
  OverviewMetrics,
  TaxComponentKey,
} from '../types/tax';
import { FINANCIAL_YEARS, STATE_NAMES } from '../data/gstDataset';
import type { MonthlyChartDatum, YearlyChartDatum } from '../lib/analytics';
import { getPreviousFinancialYear } from '../lib/analytics';
import { formatCrore, formatCroreShort, formatPercent } from '../lib/formatters';
import { exportChartSvg } from '../lib/exportUtils';

interface RevenueTrendChartProps {
  filters: FilterState;
  monthlyData: MonthlyChartDatum[];
  yearlyData: YearlyChartDatum[];
  overview: OverviewMetrics;
  onFilterChange: (next: FilterState) => void;
  onToast: (message: string) => void;
}

const COMP_OPTIONS: Array<{ key: TaxComponentKey; label: string }> = [
  { key: 'ALL', label: 'All GST' },
  { key: 'CGST', label: 'CGST' },
  { key: 'SGST', label: 'SGST' },
  { key: 'IGST', label: 'IGST' },
  { key: 'CESS', label: 'Cess' },
];

export const RevenueTrendChart: React.FC<RevenueTrendChartProps> = ({
  filters,
  monthlyData,
  yearlyData,
  overview,
  onFilterChange,
  onToast,
}) => {
  const [viewMode, setViewMode] = useState<'monthly' | 'yearly'>('monthly');
  const [showPrevYear, setShowPrevYear] = useState(true);
  const prevFy = getPreviousFinancialYear(filters.financialYear);

  const compLabel = filters.taxComponent === 'ALL' ? 'Total GST' : filters.taxComponent;

  const handleExportSvg = () => {
    const ok = exportChartSvg(
      'main-revenue-chart',
      `taxscope-trend-${viewMode}-${filters.state}-${filters.financialYear}-${filters.taxComponent}`
    );
    onToast(ok ? 'Chart exported as SVG.' : 'Unable to export chart right now.');
  };

  return (
    <section id="revenue-analysis" className="bg-[#F5F3EE] scroll-mt-20">
      <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12 pt-16 lg:pt-24 pb-12">
        {/* Heading + Primary Controls */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 rule-b">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#85877F]">
              02 — Revenue Analysis
            </span>
            <h2 className="font-editorial mt-2 text-[clamp(2.2rem,3.8vw,3.5rem)] font-normal tracking-[-0.02em] leading-[1.06] text-[#202522]">
              Follow the revenue.
            </h2>
            <p className="mt-2 text-[14px] text-[#5C5E57] max-w-[560px]">
              {viewMode === 'monthly'
                ? `Monthly ${compLabel} collection curve for ${filters.state} in ${filters.financialYear}${
                    showPrevYear && prevFy ? ` plotted against ${prevFy}` : ''
                  }.`
                : `Multi-year fiscal trajectory of ${compLabel} for ${filters.state} (${overview.effectiveRangeLabel}).`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Monthly / Yearly Toggle */}
            <div
              className="inline-flex border border-[#202522]/18 bg-[#ECE9E1]/60"
              role="group"
              aria-label="Chart timeframe"
            >
              <button
                type="button"
                onClick={() => setViewMode('monthly')}
                className={`px-3.5 py-2 text-[11px] font-mono uppercase tracking-[0.12em] transition-colors cursor-pointer ${
                  viewMode === 'monthly'
                    ? 'bg-[#202522] text-[#F5F3EE]'
                    : 'text-[#5C5E57] hover:text-[#202522]'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setViewMode('yearly')}
                className={`px-3.5 py-2 text-[11px] font-mono uppercase tracking-[0.12em] transition-colors cursor-pointer ${
                  viewMode === 'yearly'
                    ? 'bg-[#202522] text-[#F5F3EE]'
                    : 'text-[#5C5E57] hover:text-[#202522]'
                }`}
              >
                Yearly
              </button>
            </div>

            {/* Previous Year Toggle */}
            {viewMode === 'monthly' && (
              <button
                type="button"
                onClick={() => setShowPrevYear((v) => !v)}
                disabled={!prevFy}
                className={`inline-flex items-center gap-2 border px-3.5 py-2 text-[11px] font-mono uppercase tracking-[0.1em] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  showPrevYear && prevFy
                    ? 'border-[#202522]/35 bg-[#F5F3EE] text-[#202522]'
                    : 'border-[#202522]/15 text-[#85877F] hover:text-[#202522]'
                }`}
              >
                {showPrevYear && prevFy ? (
                  <Eye className="h-3.5 w-3.5 text-[#315CF5]" />
                ) : (
                  <EyeOff className="h-3.5 w-3.5" />
                )}
                Prior Year
              </button>
            )}

            {/* Chart Export */}
            <button
              type="button"
              onClick={handleExportSvg}
              className="inline-flex items-center gap-1.5 border border-[#202522]/18 px-3 py-2 text-[11px] font-mono uppercase tracking-[0.1em] text-[#5C5E57] hover:border-[#202522] hover:text-[#202522] transition-colors cursor-pointer"
              title="Export chart as SVG"
            >
              <Download className="h-3.5 w-3.5" />
              SVG
            </button>
          </div>
        </div>

        {/* Chart-level synchronized selectors */}
        <div className="flex flex-wrap items-center justify-between gap-4 py-4 rule-b text-[12px]">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <label className="flex items-center gap-2">
              <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#85877F]">
                State
              </span>
              <select
                value={filters.state}
                onChange={(e) => onFilterChange({ ...filters, state: e.target.value })}
                aria-label="Chart state selector"
                className="bg-transparent font-medium text-[#202522] border-b border-transparent hover:border-[#202522]/30 cursor-pointer"
              >
                {STATE_NAMES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center gap-2">
              <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#85877F]">
                FY
              </span>
              <select
                value={filters.financialYear}
                onChange={(e) =>
                  onFilterChange({
                    ...filters,
                    financialYear: e.target.value as FinancialYear,
                  })
                }
                aria-label="Chart financial year selector"
                className="bg-transparent font-medium text-[#202522] border-b border-transparent hover:border-[#202522]/30 cursor-pointer"
              >
                {[...FINANCIAL_YEARS].reverse().map((fy) => (
                  <option key={fy} value={fy}>
                    {fy}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center gap-2">
              <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#85877F]">
                Component
              </span>
              <select
                value={filters.taxComponent}
                onChange={(e) =>
                  onFilterChange({
                    ...filters,
                    taxComponent: e.target.value as TaxComponentKey,
                  })
                }
                aria-label="Chart tax component selector"
                className="bg-transparent font-medium text-[#202522] border-b border-transparent hover:border-[#202522]/30 cursor-pointer"
              >
                {COMP_OPTIONS.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Inline Legend */}
          <div className="flex flex-wrap items-center gap-5 font-mono text-[11px] text-[#5C5E57]">
            {viewMode === 'monthly' ? (
              <>
                <span className="inline-flex items-center gap-2">
                  <span className="h-2.5 w-2.5 bg-[#315CF5]" /> {filters.financialYear}
                </span>
                {showPrevYear && prevFy && (
                  <span className="inline-flex items-center gap-2">
                    <span className="h-[2px] w-4 border-t-2 border-dashed border-[#85877F]" />{' '}
                    {prevFy}
                  </span>
                )}
                <span className="inline-flex items-center gap-2">
                  <span className="h-[1px] w-4 bg-[#176B50]" /> Period avg
                </span>
              </>
            ) : (
              <>
                <span className="inline-flex items-center gap-2">
                  <span className="h-2.5 w-2.5 bg-[#315CF5]" /> Selected FY
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="h-2.5 w-2.5 bg-[#202522]/80" /> Other FYs
                </span>
              </>
            )}
          </div>
        </div>

        {/* Main Chart Canvas */}
        <div id="main-revenue-chart" className="pt-8 pb-4">
          {viewMode === 'monthly' ? (
            monthlyData.length === 0 ? (
              <div className="flex h-[360px] items-center justify-center border border-dashed border-[#202522]/20 text-[14px] text-[#5C5E57]">
                No collection records available for the selected filter combination.
              </div>
            ) : (
              <div className="h-[360px] sm:h-[420px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={monthlyData}
                    margin={{ top: 14, right: 16, left: 6, bottom: 4 }}
                  >
                    <defs>
                      <linearGradient id="revAreaFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#315CF5" stopOpacity={0.14} />
                        <stop offset="100%" stopColor="#315CF5" stopOpacity={0.01} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      vertical={false}
                      stroke="rgba(32,37,34,0.1)"
                      strokeDasharray="2 4"
                    />
                    <XAxis
                      dataKey="month"
                      axisLine={{ stroke: 'rgba(32,37,34,0.2)' }}
                      tickLine={false}
                      tick={{ fill: '#5C5E57', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
                      dy={8}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      width={68}
                      tickFormatter={(v) => formatCroreShort(v)}
                      tick={{ fill: '#85877F', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
                    />
                    <Tooltip
                      cursor={{ stroke: '#202522', strokeWidth: 1, strokeOpacity: 0.25 }}
                      content={({ active, payload }) => {
                        if (!active || !payload || payload.length === 0) return null;
                        const d = payload[0].payload as MonthlyChartDatum;
                        return (
                          <div className="bg-[#171C24] text-[#F5F3EE] px-4 py-3 shadow-xl border border-white/10 min-w-[215px]">
                            <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#9BA09B]">
                              {d.monthLabel} · {compLabel}
                            </div>
                            <div className="mt-1.5 font-editorial text-[24px] leading-none tabular-nums">
                              {formatCrore(d.current, false)}
                            </div>
                            {d.previous !== null && prevFy && (
                              <div className="mt-2 pt-2 border-t border-white/12 flex items-center justify-between text-[11px] font-mono">
                                <span className="text-[#9BA09B]">{prevFy}</span>
                                <span className="tabular-nums">{formatCrore(d.previous, true)}</span>
                              </div>
                            )}
                            {d.yoyPct !== null && (
                              <div className="mt-1 flex items-center justify-between text-[11px] font-mono">
                                <span className="text-[#9BA09B]">YoY Delta</span>
                                <span
                                  className={`tabular-nums ${
                                    d.yoyPct >= 0 ? 'text-[#52C49A]' : 'text-[#E89B6C]'
                                  }`}
                                >
                                  {formatPercent(d.yoyPct)}
                                </span>
                              </div>
                            )}
                          </div>
                        );
                      }}
                    />
                    <ReferenceLine
                      y={overview.avgMonthlyCollection}
                      stroke="#176B50"
                      strokeWidth={1.2}
                      strokeDasharray="4 4"
                      label={{
                        value: `Avg ${formatCroreShort(overview.avgMonthlyCollection)}`,
                        position: 'insideTopRight',
                        fill: '#176B50',
                        fontSize: 10,
                        fontFamily: 'JetBrains Mono, monospace',
                      }}
                    />
                    {showPrevYear && prevFy && (
                      <Line
                        type="monotone"
                        dataKey="previous"
                        name={prevFy}
                        stroke="#85877F"
                        strokeWidth={1.75}
                        strokeDasharray="5 4"
                        dot={false}
                        activeDot={{ r: 4, fill: '#85877F', stroke: '#F5F3EE', strokeWidth: 2 }}
                      />
                    )}
                    <Area
                      type="monotone"
                      dataKey="current"
                      name={filters.financialYear}
                      stroke="#315CF5"
                      strokeWidth={2.5}
                      fill="url(#revAreaFill)"
                      dot={{ r: 3.5, fill: '#315CF5', stroke: '#F5F3EE', strokeWidth: 1.5 }}
                      activeDot={{ r: 6, fill: '#315CF5', stroke: '#F5F3EE', strokeWidth: 2 }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            )
          ) : (
            <div className="h-[360px] sm:h-[420px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={yearlyData}
                  margin={{ top: 14, right: 16, left: 6, bottom: 4 }}
                  barCategoryGap="26%"
                >
                  <CartesianGrid
                    vertical={false}
                    stroke="rgba(32,37,34,0.1)"
                    strokeDasharray="2 4"
                  />
                  <XAxis
                    dataKey="shortYear"
                    axisLine={{ stroke: 'rgba(32,37,34,0.2)' }}
                    tickLine={false}
                    tick={{ fill: '#5C5E57', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
                    dy={8}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    width={68}
                    tickFormatter={(v) => formatCroreShort(v)}
                    tick={{ fill: '#85877F', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(32,37,34,0.05)' }}
                    content={({ active, payload }) => {
                      if (!active || !payload || payload.length === 0) return null;
                      const d = payload[0].payload as YearlyChartDatum;
                      return (
                        <div className="bg-[#171C24] text-[#F5F3EE] px-4 py-3 shadow-xl border border-white/10 min-w-[205px]">
                          <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#9BA09B]">
                            {d.financialYear} · {overview.effectiveRangeLabel}
                          </div>
                          <div className="mt-1.5 font-editorial text-[24px] leading-none tabular-nums">
                            {formatCrore(d.current, true)}
                          </div>
                          <div className="mt-1 font-mono text-[11px] text-[#9BA09B] tabular-nums">
                            {formatCrore(d.current, false)}
                          </div>
                          {d.yoyPct !== null && (
                            <div className="mt-2 pt-2 border-t border-white/12 flex items-center justify-between text-[11px] font-mono">
                              <span className="text-[#9BA09B]">YoY Growth</span>
                              <span
                                className={`tabular-nums ${
                                  d.yoyPct >= 0 ? 'text-[#52C49A]' : 'text-[#E89B6C]'
                                }`}
                              >
                                {formatPercent(d.yoyPct)}
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    }}
                  />
                  <Bar
                    dataKey="current"
                    radius={[0, 0, 0, 0]}
                    onClick={(data) => {
                      const payload = data?.payload as YearlyChartDatum | undefined;
                      if (payload?.financialYear) {
                        onFilterChange({
                          ...filters,
                          financialYear: payload.financialYear,
                        });
                      }
                    }}
                    className="cursor-pointer"
                  >
                    {yearlyData.map((entry) => (
                      <Cell
                        key={entry.financialYear}
                        fill={entry.isSelected ? '#315CF5' : '#202522'}
                        fillOpacity={entry.isSelected ? 1 : 0.78}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Summary Analytical Ribbon */}
        <div className="mt-4 pt-6 pb-2 rule-t grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#85877F]">
              Highest Month
            </p>
            <p className="mt-1.5 font-editorial text-[1.65rem] leading-none text-[#202522] tabular-nums">
              {overview.highestMonth ? formatCrore(overview.highestMonth.value, true) : '—'}
            </p>
            <p className="mt-1 text-[12px] text-[#5C5E57]">
              {overview.highestMonth?.label ?? '—'}
            </p>
          </div>

          <div>
            <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#85877F]">
              Lowest Month
            </p>
            <p className="mt-1.5 font-editorial text-[1.65rem] leading-none text-[#202522] tabular-nums">
              {overview.lowestMonth ? formatCrore(overview.lowestMonth.value, true) : '—'}
            </p>
            <p className="mt-1 text-[12px] text-[#5C5E57]">
              {overview.lowestMonth?.label ?? '—'}
            </p>
          </div>

          <div>
            <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#85877F]">
              Average Monthly
            </p>
            <p className="mt-1.5 font-editorial text-[1.65rem] leading-none text-[#202522] tabular-nums">
              {formatCrore(overview.avgMonthlyCollection, true)}
            </p>
            <p className="mt-1 text-[12px] text-[#5C5E57]">
              Across {overview.monthCount} selected month{overview.monthCount === 1 ? '' : 's'}
            </p>
          </div>

          <div>
            <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#85877F]">
              Percentage Growth
            </p>
            <p
              className={`mt-1.5 font-editorial text-[1.65rem] leading-none tabular-nums ${
                overview.yoyGrowthPct === null
                  ? 'text-[#85877F]'
                  : overview.yoyGrowthPct >= 0
                  ? 'text-[#176B50]'
                  : 'text-[#D77A43]'
              }`}
            >
              {formatPercent(overview.yoyGrowthPct)}
            </p>
            <p className="mt-1 text-[12px] text-[#5C5E57]">
              {prevFy ? `vs ${prevFy}` : 'Base comparison year'}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
