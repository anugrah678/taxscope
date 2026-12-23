import React, { useEffect } from 'react';
import {
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, X } from 'lucide-react';
import type { DetectedAnomaly } from '../types/tax';
import { formatCrore, formatCroreShort, formatPercent } from '../lib/formatters';

interface AnomalyDetailProps {
  anomaly: DetectedAnomaly | null;
  onClose: () => void;
}

export const AnomalyDetail: React.FC<AnomalyDetailProps> = ({ anomaly, onClose }) => {
  useEffect(() => {
    if (!anomaly) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [anomaly, onClose]);

  if (!anomaly) return null;

  const targetPoint = anomaly.historicalSeries.find((p) => p.isTarget);
  const isPositive = anomaly.deviationPct >= 0;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="anomaly-detail-title"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#171C24]/70 backdrop-blur-[2px] backdrop-enter"
        onClick={onClose}
      />

      {/* Slide-over panel */}
      <div className="relative z-10 w-full max-w-[600px] h-full overflow-y-auto bg-[#F5F3EE] text-[#202522] shadow-2xl drawer-enter flex flex-col">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-[#F5F3EE] px-6 sm:px-8 py-5 rule-b flex items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono uppercase tracking-[0.15em]">
              <span className="text-[#85877F]">Anomaly Inspection</span>
              <span className="text-[#85877F]">·</span>
              <span
                className={
                  anomaly.severity === 'High'
                    ? 'text-[#D77A43] font-medium'
                    : anomaly.severity === 'Medium'
                    ? 'text-[#9A6E1E] font-medium'
                    : 'text-[#5C5E57]'
                }
              >
                {anomaly.severity} Severity
              </span>
            </div>
            <h3
              id="anomaly-detail-title"
              className="font-editorial mt-1.5 text-[2rem] leading-tight font-normal text-[#202522]"
            >
              {anomaly.state} — {anomaly.monthLabel}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-9 w-9 shrink-0 inline-flex items-center justify-center border border-[#202522]/18 text-[#202522] hover:bg-[#202522] hover:text-[#F5F3EE] transition-colors cursor-pointer"
            aria-label="Close inspection panel"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 sm:px-8 py-7 space-y-8 flex-1">
          {/* Actual vs Expected headline strip */}
          <div className="grid grid-cols-3 gap-4 pb-6 rule-b">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#85877F]">
                Actual
              </p>
              <p className="font-editorial mt-1 text-[1.6rem] leading-none text-[#202522] tabular-nums">
                {formatCrore(anomaly.actualValue, true)}
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#85877F]">
                Expected
              </p>
              <p className="font-editorial mt-1 text-[1.6rem] leading-none text-[#5C5E57] tabular-nums">
                {formatCrore(anomaly.expectedValue, true)}
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#85877F]">
                Deviation
              </p>
              <p
                className={`font-editorial mt-1 text-[1.6rem] leading-none tabular-nums ${
                  isPositive ? 'text-[#176B50]' : 'text-[#D77A43]'
                }`}
              >
                {formatPercent(anomaly.deviationPct)}
              </p>
            </div>
          </div>

          {/* Reason Flagged */}
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#85877F] mb-2">
              Why This Observation Was Flagged
            </p>
            <p className="text-[14.5px] leading-relaxed text-[#202522]">{anomaly.reason}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {anomaly.methodsTriggered.map((m) => (
                <span
                  key={m}
                  className="bg-[#ECE9E1] border border-[#202522]/15 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[#202522]"
                >
                  {m}
                </span>
              ))}
            </div>
          </div>

          {/* Comparison Chart */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#85877F]">
                Historical Context (Actual vs Seasonal Expected)
              </p>
              <span className="font-mono text-[10px] text-[#5C5E57]">
                {anomaly.component}
              </span>
            </div>

            <div className="h-[240px] w-full bg-[#ECE9E1]/50 p-3">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={anomaly.historicalSeries}
                  margin={{ top: 10, right: 12, left: 0, bottom: 2 }}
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
                    tickFormatter={(v: string) => v.slice(0, 3)}
                    tick={{ fill: '#5C5E57', fontSize: 10, fontFamily: 'JetBrains Mono, monospace' }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    width={58}
                    tickFormatter={(v) => formatCroreShort(v)}
                    tick={{ fill: '#85877F', fontSize: 10, fontFamily: 'JetBrains Mono, monospace' }}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload || !payload.length) return null;
                      const pt = payload[0].payload;
                      return (
                        <div className="bg-[#171C24] text-[#F5F3EE] px-3 py-2 text-[11px] font-mono">
                          <div className="text-[#9BA09B]">{pt.label}</div>
                          <div className="mt-1">Actual: {formatCrore(pt.actual, true)}</div>
                          <div className="text-[#9BA09B]">
                            Expected: {formatCrore(pt.expected, true)}
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="expected"
                    stroke="#85877F"
                    strokeWidth={1.6}
                    strokeDasharray="4 4"
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="actual"
                    stroke="#315CF5"
                    strokeWidth={2.2}
                    dot={{ r: 2.5, fill: '#315CF5' }}
                  />
                  {targetPoint && (
                    <ReferenceDot
                      x={targetPoint.label}
                      y={targetPoint.actual}
                      r={6}
                      fill="#D77A43"
                      stroke="#F5F3EE"
                      strokeWidth={2}
                    />
                  )}
                </ComposedChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 flex flex-wrap gap-4 font-mono text-[10px] text-[#5C5E57]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-[2px] w-3 bg-[#315CF5]" /> Actual
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-[1.5px] w-3 border-t border-dashed border-[#85877F]" /> Expected
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#D77A43]" /> Flagged month
              </span>
            </div>
          </div>

          {/* Supporting Statistical Diagnostics */}
          <div className="pt-5 rule-t">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#85877F] mb-4">
              Supporting Statistical Evidence
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-y-5 gap-x-4 text-[13px]">
              <div>
                <span className="block font-mono text-[10px] uppercase text-[#85877F]">
                  Robust Z-Score
                </span>
                <span className="mt-0.5 block font-mono font-medium text-[#202522] tabular-nums">
                  {anomaly.zScore >= 0 ? '+' : ''}
                  {anomaly.zScore.toFixed(2)} σ
                </span>
              </div>
              <div>
                <span className="block font-mono text-[10px] uppercase text-[#85877F]">
                  Isolation Score
                </span>
                <span className="mt-0.5 block font-mono font-medium text-[#202522] tabular-nums">
                  {anomaly.isolationScore.toFixed(3)}
                </span>
              </div>
              <div>
                <span className="block font-mono text-[10px] uppercase text-[#85877F]">
                  IQR Fence Distance
                </span>
                <span className="mt-0.5 block font-mono font-medium text-[#202522] tabular-nums">
                  {anomaly.iqrDistance > 0 ? `${anomaly.iqrDistance.toFixed(2)}× IQR` : 'Inside'}
                </span>
              </div>
              <div>
                <span className="block font-mono text-[10px] uppercase text-[#85877F]">
                  Sample Mean Dev.
                </span>
                <span className="mt-0.5 block font-mono text-[#5C5E57] tabular-nums">
                  {formatPercent(anomaly.statsContext.mean)}
                </span>
              </div>
              <div>
                <span className="block font-mono text-[10px] uppercase text-[#85877F]">
                  Residual Std Dev
                </span>
                <span className="mt-0.5 block font-mono text-[#5C5E57] tabular-nums">
                  ±{anomaly.statsContext.stdDev.toFixed(1)}%
                </span>
              </div>
              <div>
                <span className="block font-mono text-[10px] uppercase text-[#85877F]">
                  Sample Size
                </span>
                <span className="mt-0.5 block font-mono text-[#5C5E57] tabular-nums">
                  {anomaly.statsContext.sampleSize} months
                </span>
              </div>
            </div>

            {anomaly.statsContext.shareOfTotalPct !== undefined &&
              anomaly.statsContext.expectedSharePct !== undefined && (
                <div className="mt-5 pt-4 rule-t flex items-center justify-between text-[13px]">
                  <span className="text-[#5C5E57]">
                    {anomaly.component} share of total GST
                  </span>
                  <span className="font-mono text-[#202522] tabular-nums">
                    {anomaly.statsContext.shareOfTotalPct.toFixed(1)}% vs{' '}
                    {anomaly.statsContext.expectedSharePct.toFixed(1)}% avg
                  </span>
                </div>
              )}
          </div>

          {/* Disclaimer */}
          <div className="flex items-start gap-3 border-l-2 border-[#D77A43] bg-[#ECE9E1]/80 p-4 text-[12px] leading-relaxed text-[#5C5E57]">
            <AlertTriangle className="h-4 w-4 text-[#D77A43] shrink-0 mt-0.5" />
            <p>
              Statistical anomalies indicate unusual patterns and do not establish fraud or
              wrongdoing. Values shown belong to the illustrative DEMO DATA snapshot.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
