import React from 'react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download } from 'lucide-react';
import type { FilterState, ForecastHorizon, ForecastResult } from '../types/tax';
import { formatCrore, formatCroreShort, formatPercent } from '../lib/formatters';
import { exportChartSvg } from '../lib/exportUtils';

interface ForecastSectionProps {
  filters: FilterState;
  horizon: ForecastHorizon;
  forecast: ForecastResult;
  onHorizonChange: (horizon: ForecastHorizon) => void;
  onToast: (message: string) => void;
}

const HORIZONS: ForecastHorizon[] = [3, 6, 12];

export const ForecastSection: React.FC<ForecastSectionProps> = ({
  filters,
  horizon,
  forecast,
  onHorizonChange,
  onToast,
}) => {
  const compLabel = filters.taxComponent === 'ALL' ? 'Total GST' : filters.taxComponent;

  // Prepare Recharts range tuple for the 95% confidence band
  const chartData = forecast.points.map((pt) => ({
    ...pt,
    band: pt.lower95 !== null && pt.upper95 !== null ? [pt.lower95, pt.upper95] : null,
  }));

  const firstForecastIndex = chartData.findIndex((d) => d.isForecast);
  const splitLabel = firstForecastIndex > 0 ? chartData[firstForecastIndex - 1].label : null;

  const handleExportSvg = () => {
    const ok = exportChartSvg(
      'forecast-chart-container',
      `taxscope-forecast-${horizon}m-${filters.state}-${filters.taxComponent}`
    );
    onToast(ok ? 'Forecast chart exported as SVG.' : 'Unable to export forecast chart.');
  };

  return (
    <section id="forecast" className="bg-[#F5F3EE] rule-b scroll-mt-20">
      <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12 py-18 lg:py-26">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 rule-b">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#85877F]">
              04 — Forecasting
            </span>
            <h2 className="font-editorial mt-2 text-[clamp(2.2rem,3.8vw,3.5rem)] font-normal tracking-[-0.02em] leading-[1.06] text-[#202522]">
              Looking ahead.
            </h2>
            <p className="mt-2.5 text-[14.5px] text-[#5C5E57] max-w-[560px]">
              Out-of-sample evaluated projection for {filters.state} ({compLabel}) using a{' '}
              <span className="text-[#202522] font-medium">{forecast.evaluation.modelName}</span>{' '}
              benchmarked against a Seasonal Naive baseline over a 12-month historical holdout.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Horizon Selector */}
            <div
              className="inline-flex border border-[#202522]/18 bg-[#ECE9E1]/60"
              role="group"
              aria-label="Forecast horizon"
            >
              {HORIZONS.map((h) => {
                const active = horizon === h;
                return (
                  <button
                    key={h}
                    type="button"
                    onClick={() => onHorizonChange(h)}
                    className={`px-4 py-2 text-[11px] font-mono uppercase tracking-[0.12em] transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#202522] text-[#F5F3EE]'
                        : 'text-[#5C5E57] hover:text-[#202522]'
                    }`}
                  >
                    {h} Months
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleExportSvg}
              disabled={!forecast.canForecast}
              className="inline-flex items-center gap-1.5 border border-[#202522]/18 px-3 py-2 text-[11px] font-mono uppercase tracking-[0.1em] text-[#5C5E57] hover:border-[#202522] hover:text-[#202522] transition-colors cursor-pointer disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5" />
              SVG
            </button>
          </div>
        </div>

        {!forecast.canForecast ? (
          <div className="mt-8 border border-dashed border-[#202522]/20 p-12 text-center text-[14px] text-[#5C5E57]">
            {forecast.reasonIfUnavailable ?? 'Insufficient history to compute a reliable forecast.'}
          </div>
        ) : (
          <div className="pt-10 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-0">
            {/* Left: Main Forecast Chart */}
            <div className="lg:col-span-8 lg:pr-10 lg:rule-r">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
                <div className="flex flex-wrap items-center gap-5 font-mono text-[11px] text-[#5C5E57]">
                  <span className="inline-flex items-center gap-2">
                    <span className="h-[2px] w-4 bg-[#202522]" /> Historical actual
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <span className="h-[2px] w-4 border-t-2 border-dashed border-[#315CF5]" />{' '}
                    Projected ({horizon}m)
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <span className="h-2.5 w-4 bg-[#315CF5]/16 border border-[#315CF5]/30" />{' '}
                    95% confidence band
                  </span>
                </div>
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#85877F]">
                  INR Crores
                </span>
              </div>

              <div id="forecast-chart-container" className="h-[340px] sm:h-[400px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={chartData}
                    margin={{ top: 14, right: 18, left: 6, bottom: 4 }}
                  >
                    <CartesianGrid
                      vertical={false}
                      stroke="rgba(32,37,34,0.1)"
                      strokeDasharray="2 4"
                    />
                    <XAxis
                      dataKey="label"
                      axisLine={{ stroke: 'rgba(32,37,34,0.2)' }}
                      tickLine={false}
                      minTickGap={22}
                      tickFormatter={(v: string) => {
                        const parts = v.split(' ');
                        return parts.length === 2 ? `${parts[0]} '${parts[1].slice(2)}` : v;
                      }}
                      tick={{ fill: '#5C5E57', fontSize: 10.5, fontFamily: 'JetBrains Mono, monospace' }}
                      dy={8}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      width={68}
                      domain={['auto', 'auto']}
                      tickFormatter={(v) => formatCroreShort(v)}
                      tick={{ fill: '#85877F', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
                    />
                    <Tooltip
                      cursor={{ stroke: '#202522', strokeWidth: 1, strokeOpacity: 0.25 }}
                      content={({ active, payload }) => {
                        if (!active || !payload || !payload.length) return null;
                        const d = payload[0].payload;
                        return (
                          <div className="bg-[#171C24] text-[#F5F3EE] px-4 py-3 shadow-xl min-w-[215px]">
                            <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#9BA09B]">
                              {d.label} · {d.isForecast ? 'Forecast' : 'Actual'}
                            </div>
                            {d.isForecast ? (
                              <>
                                <div className="mt-1.5 font-editorial text-[24px] leading-none text-[#8CA8FF] tabular-nums">
                                  {formatCrore(d.predicted ?? 0, true)}
                                </div>
                                <div className="mt-2 pt-2 border-t border-white/12 text-[11px] font-mono text-[#A7ACA6] space-y-1">
                                  <div className="flex justify-between gap-4">
                                    <span>95% Range</span>
                                    <span className="tabular-nums text-[#F5F3EE]">
                                      {formatCroreShort(d.lower95 ?? 0)}–{formatCroreShort(d.upper95 ?? 0)}
                                    </span>
                                  </div>
                                  {d.baseline !== null && (
                                    <div className="flex justify-between gap-4">
                                      <span>Naive baseline</span>
                                      <span className="tabular-nums">{formatCrore(d.baseline, true)}</span>
                                    </div>
                                  )}
                                </div>
                              </>
                            ) : (
                              <div className="mt-1.5 font-editorial text-[24px] leading-none tabular-nums">
                                {formatCrore(d.actual ?? 0, true)}
                              </div>
                            )}
                          </div>
                        );
                      }}
                    />
                    {splitLabel && (
                      <ReferenceLine
                        x={splitLabel}
                        stroke="#202522"
                        strokeOpacity={0.35}
                        strokeDasharray="3 3"
                        label={{
                          value: 'Forecast →',
                          position: 'insideTopRight',
                          fill: '#5C5E57',
                          fontSize: 10,
                          fontFamily: 'JetBrains Mono, monospace',
                        }}
                      />
                    )}
                    <Area
                      type="monotone"
                      dataKey="band"
                      stroke="none"
                      fill="#315CF5"
                      fillOpacity={0.14}
                      isAnimationActive={false}
                      connectNulls
                    />
                    <Line
                      type="monotone"
                      dataKey="actual"
                      stroke="#202522"
                      strokeWidth={2.2}
                      dot={false}
                      activeDot={{ r: 4.5, fill: '#202522', stroke: '#F5F3EE', strokeWidth: 2 }}
                      connectNulls={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="predicted"
                      stroke="#315CF5"
                      strokeWidth={2.3}
                      strokeDasharray="6 4"
                      dot={{ r: 3, fill: '#315CF5', stroke: '#F5F3EE', strokeWidth: 1.5 }}
                      activeDot={{ r: 5.5, fill: '#315CF5', stroke: '#F5F3EE', strokeWidth: 2 }}
                      connectNulls={false}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Right: Projected Total + Honest Holdout Metrics */}
            <div className="lg:col-span-4 lg:pl-10 flex flex-col justify-between gap-8">
              {/* Projected Summary */}
              <div className="pb-7 rule-b">
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#85877F]">
                  Next {horizon} Months Projection
                </span>
                <div className="font-editorial mt-2 text-[2.9rem] leading-none text-[#202522] tabular-nums">
                  {formatCrore(forecast.predictedTotal, true)}
                </div>
                <p className="mt-2 font-mono text-[12px] text-[#5C5E57] tabular-nums">
                  Prior comparable period: {formatCrore(forecast.comparableHistoricalTotal, true)}
                </p>
                <div className="mt-3 flex items-center gap-2 text-[13px]">
                  <span
                    className={`font-medium tabular-nums ${
                      (forecast.expectedGrowthPct ?? 0) >= 0 ? 'text-[#176B50]' : 'text-[#D77A43]'
                    }`}
                  >
                    {formatPercent(forecast.expectedGrowthPct)} expected growth
                  </span>
                </div>
              </div>

              {/* Holdout Evaluation Table */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#85877F]">
                    Holdout Evaluation ({forecast.evaluation.holdoutMonths} mo)
                  </span>
                  {forecast.evaluation.improvementOverBaselinePct !== null && (
                    <span
                      className={`font-mono text-[10px] uppercase tracking-[0.1em] ${
                        forecast.evaluation.improvementOverBaselinePct >= 0
                          ? 'text-[#176B50]'
                          : 'text-[#D77A43]'
                      }`}
                    >
                      {forecast.evaluation.improvementOverBaselinePct >= 0 ? '−' : '+'}
                      {Math.abs(forecast.evaluation.improvementOverBaselinePct).toFixed(1)}% RMSE vs
                      naive
                    </span>
                  )}
                </div>

                <table className="w-full text-[12.5px] border-collapse">
                  <thead>
                    <tr className="rule-b text-[10px] font-mono uppercase tracking-[0.12em] text-[#85877F]">
                      <th className="py-2 text-left font-normal">Metric</th>
                      <th className="py-2 text-right font-normal text-[#315CF5]">Model</th>
                      <th className="py-2 text-right font-normal">Baseline</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#202522]/10 font-mono tabular-nums">
                    <tr>
                      <td className="py-2.5 text-[#5C5E57]">MAE</td>
                      <td className="py-2.5 text-right text-[#202522] font-medium">
                        {formatCrore(forecast.evaluation.mae, true)}
                      </td>
                      <td className="py-2.5 text-right text-[#85877F]">
                        {formatCrore(forecast.evaluation.baselineMae, true)}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 text-[#5C5E57]">RMSE</td>
                      <td className="py-2.5 text-right text-[#202522] font-medium">
                        {formatCrore(forecast.evaluation.rmse, true)}
                      </td>
                      <td className="py-2.5 text-right text-[#85877F]">
                        {formatCrore(forecast.evaluation.baselineRmse, true)}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 text-[#5C5E57]">MAPE</td>
                      <td className="py-2.5 text-right text-[#202522] font-medium">
                        {forecast.evaluation.mape !== null
                          ? `${forecast.evaluation.mape.toFixed(2)}%`
                          : 'N/A'}
                      </td>
                      <td className="py-2.5 text-right text-[#85877F]">
                        {forecast.evaluation.baselineMape !== null
                          ? `${forecast.evaluation.baselineMape.toFixed(2)}%`
                          : 'N/A'}
                      </td>
                    </tr>
                  </tbody>
                </table>

                <p className="mt-4 text-[11.5px] leading-relaxed text-[#85877F]">
                  Model trained on the first 72 months and evaluated strictly out-of-sample on FY
                  2025–26 actuals against {forecast.evaluation.baselineName}. Intervals reflect
                  empirical holdout residual variance.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
