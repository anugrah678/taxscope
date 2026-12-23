import React, { useMemo } from 'react';
import { ArrowDownRight } from 'lucide-react';
import type { FinancialYear, MonthlyGstRecord } from '../types/tax';
import { FINANCIAL_YEARS, STATE_NAMES } from '../data/gstDataset';
import { formatCroreShort } from '../lib/formatters';

interface HeroProps {
  selectedState: string;
  selectedYear: FinancialYear;
  records: MonthlyGstRecord[];
  onStateChange: (state: string) => void;
  onYearChange: (fy: FinancialYear) => void;
  onAnalyse: () => void;
}

/**
 * Generates an editorial abstract SVG visual derived directly from the
 * selected state's normalized multi-year trajectory.
 */
function buildAbstractPaths(series: MonthlyGstRecord[]): {
  primaryPath: string;
  secondaryPath: string;
  nodes: Array<{ x: number; y: number; label: string; value: number; isPeak: boolean }>;
  fyTicks: string[];
} {
  const width = 560;
  const height = 360;
  const padX = 28;
  const padTop = 36;
  const padBottom = 56;
  const plotW = width - padX * 2;
  const plotH = height - padTop - padBottom;

  if (series.length === 0) {
    return {
      primaryPath: '',
      secondaryPath: '',
      nodes: [],
      fyTicks: [],
    };
  }

  const values = series.map((r) => r.total);
  const minV = Math.min(...values) * 0.86;
  const maxV = Math.max(...values) * 1.06;
  const span = Math.max(maxV - minV, 1);

  const coords = series.map((r, i) => {
    const x = padX + (i / Math.max(series.length - 1, 1)) * plotW;
    const y = padTop + plotH - ((r.total - minV) / span) * plotH;
    return { x, y, r };
  });

  // Smooth quadratic polyline for primary trajectory
  const primaryPath = coords
    .map((c, i) => {
      if (i === 0) return `M ${c.x.toFixed(1)} ${c.y.toFixed(1)}`;
      const prev = coords[i - 1];
      const cx = (prev.x + c.x) / 2;
      return `Q ${cx.toFixed(1)} ${prev.y.toFixed(1)}, ${c.x.toFixed(1)} ${c.y.toFixed(1)}`;
    })
    .join(' ');

  // Secondary smoothed baseline curve (IGST + CGST proportional ribbon)
  const secondaryCoords = series.map((r, i) => {
    const x = padX + (i / Math.max(series.length - 1, 1)) * plotW;
    const ratio = r.total > 0 ? (r.igst + r.sgst * 0.35) / r.total : 0.6;
    const y = padTop + plotH - (((r.total * ratio) - minV * 0.4) / span) * plotH * 0.92;
    return { x, y: Math.min(padTop + plotH + 6, Math.max(padTop + 10, y)) };
  });

  const secondaryPath = secondaryCoords
    .map((c, i) => {
      if (i === 0) return `M ${c.x.toFixed(1)} ${c.y.toFixed(1)}`;
      const prev = secondaryCoords[i - 1];
      const cx = (prev.x + c.x) / 2;
      return `Q ${cx.toFixed(1)} ${prev.y.toFixed(1)}, ${c.x.toFixed(1)} ${c.y.toFixed(1)}`;
    })
    .join(' ');

  // Sample annual peaks/endpoints as editorial nodes
  const nodes: Array<{ x: number; y: number; label: string; value: number; isPeak: boolean }> = [];
  const step = Math.max(1, Math.floor(coords.length / 7));
  let maxPointIdx = 0;
  for (let i = 1; i < coords.length; i++) {
    if (coords[i].r.total > coords[maxPointIdx].r.total) maxPointIdx = i;
  }

  for (let i = 0; i < coords.length; i += step) {
    nodes.push({
      x: coords[i].x,
      y: coords[i].y,
      label: coords[i].r.financialYear.replace('FY ', ''),
      value: coords[i].r.total,
      isPeak: i === maxPointIdx,
    });
  }

  const last = coords[coords.length - 1];
  if (nodes.length === 0 || Math.abs(nodes[nodes.length - 1].x - last.x) > 28) {
    nodes.push({
      x: last.x,
      y: last.y,
      label: last.r.monthLabel,
      value: last.r.total,
      isPeak: coords.length - 1 === maxPointIdx,
    });
  }

  const fyTicks = ['19–20', '21–22', '23–24', '25–26'];
  return { primaryPath, secondaryPath, nodes, fyTicks };
}

export const Hero: React.FC<HeroProps> = ({
  selectedState,
  selectedYear,
  records,
  onStateChange,
  onYearChange,
  onAnalyse,
}) => {
  const visual = useMemo(() => buildAbstractPaths(records), [records]);
  const latestRecord = records[records.length - 1];

  return (
    <section id="top" className="relative bg-[#F5F3EE] rule-b">
      <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12 py-12 sm:py-16 lg:py-22">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          {/* Left Editorial Column */}
          <div className="lg:col-span-7 lg:pr-8">
            <div className="flex items-center gap-3 text-[11px] font-mono uppercase tracking-[0.2em] text-[#5C5E57]">
              <span className="inline-block h-[1px] w-7 bg-[#202522]/40" />
              India / Public Finance / Analytics
            </div>

            <h1 className="font-editorial mt-6 text-[clamp(2.6rem,5.4vw,4.9rem)] font-normal leading-[1.03] tracking-[-0.025em] text-[#202522]">
              Understanding the movement of India’s{' '}
              <span className="italic text-[#315CF5]">tax revenue.</span>
            </h1>

            <p className="mt-6 max-w-[540px] text-[16px] sm:text-[17px] leading-[1.6] text-[#5C5E57]">
              An intelligent view of revenue trends, collection patterns and fiscal behaviour
              across India’s GST regime—built with transparent statistical anomaly detection
              and evaluated time-series forecasting.
            </p>

            {/* Inline Editorial Controls */}
            <div className="mt-10 pt-7 rule-t">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
                <div className="sm:col-span-4">
                  <label
                    htmlFor="hero-state-select"
                    className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#85877F] mb-2"
                  >
                    Jurisdiction
                  </label>
                  <select
                    id="hero-state-select"
                    value={selectedState}
                    onChange={(e) => onStateChange(e.target.value)}
                    className="w-full h-11 bg-transparent border-b border-[#202522]/35 text-[14px] font-medium text-[#202522] pr-6 focus:border-[#315CF5] transition-colors cursor-pointer"
                  >
                    {STATE_NAMES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-4">
                  <label
                    htmlFor="hero-fy-select"
                    className="block text-[10px] font-mono uppercase tracking-[0.16em] text-[#85877F] mb-2"
                  >
                    Financial Year
                  </label>
                  <select
                    id="hero-fy-select"
                    value={selectedYear}
                    onChange={(e) => onYearChange(e.target.value as FinancialYear)}
                    className="w-full h-11 bg-transparent border-b border-[#202522]/35 text-[14px] font-medium text-[#202522] pr-6 focus:border-[#315CF5] transition-colors cursor-pointer"
                  >
                    {[...FINANCIAL_YEARS].reverse().map((fy) => (
                      <option key={fy} value={fy}>
                        {fy}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-4">
                  <button
                    type="button"
                    onClick={onAnalyse}
                    className="group w-full h-11 inline-flex items-center justify-center gap-2 bg-[#202522] px-5 text-[13px] font-medium tracking-[0.02em] text-[#F5F3EE] transition-colors hover:bg-[#315CF5] cursor-pointer"
                  >
                    <span>Analyse Revenue</span>
                    <ArrowDownRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
                  </button>
                </div>
              </div>

              <p className="mt-4 text-[11px] font-mono text-[#85877F]">
                Illustrative demo dataset · 7 financial years (Apr 2019 – Mar 2026) · Values in ₹ crore
              </p>
            </div>
          </div>

          {/* Right Abstract Revenue Curve Visual */}
          <div className="lg:col-span-5">
            <div className="relative lg:pl-8 lg:rule-l">
              <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.16em] text-[#85877F] mb-3">
                <span>Trajectory · {selectedState}</span>
                <span>FY20–FY26 (Normalized)</span>
              </div>

              <div className="relative bg-[#ECE9E1]/55 p-3 sm:p-4">
                <svg
                  viewBox="0 0 560 360"
                  className="w-full h-auto overflow-visible"
                  role="img"
                  aria-label={`Abstract multi-year GST revenue trajectory for ${selectedState}`}
                >
                  {/* Subtle horizontal coordinate rules */}
                  {[60, 128, 196, 264, 304].map((y) => (
                    <line
                      key={y}
                      x1="28"
                      y1={y}
                      x2="532"
                      y2={y}
                      stroke="rgba(32,37,34,0.09)"
                      strokeWidth="1"
                      strokeDasharray={y === 304 ? undefined : '2 5'}
                    />
                  ))}

                  {/* Vertical hairline anchors */}
                  {[28, 196, 364, 532].map((x) => (
                    <line
                      key={x}
                      x1={x}
                      y1="32"
                      x2={x}
                      y2="304"
                      stroke="rgba(32,37,34,0.05)"
                      strokeWidth="1"
                    />
                  ))}

                  {/* Secondary smoothed component line */}
                  {visual.secondaryPath && (
                    <path
                      key={`sec-${selectedState}`}
                      d={visual.secondaryPath}
                      fill="none"
                      stroke="#176B50"
                      strokeWidth="1.25"
                      strokeOpacity="0.45"
                      strokeDasharray="4 4"
                      className="hero-curve-draw-slow"
                    />
                  )}

                  {/* Primary revenue curve */}
                  {visual.primaryPath && (
                    <path
                      key={`pri-${selectedState}`}
                      d={visual.primaryPath}
                      fill="none"
                      stroke="#315CF5"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      className="hero-curve-draw"
                    />
                  )}

                  {/* Fine connecting stems & data points */}
                  {visual.nodes.map((node, idx) => (
                    <g
                      key={`${selectedState}-${idx}`}
                      className="hero-node-float"
                      style={{ animationDelay: `${idx * 0.4}s` }}
                    >
                      <line
                        x1={node.x}
                        y1={node.y}
                        x2={node.x}
                        y2={304}
                        stroke={idx === visual.nodes.length - 1 ? '#315CF5' : 'rgba(32,37,34,0.14)'}
                        strokeWidth="1"
                        strokeDasharray="2 3"
                      />
                      {idx === visual.nodes.length - 1 && (
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r="7"
                          fill="none"
                          stroke="#315CF5"
                          strokeWidth="1.2"
                          className="hero-pulse-ring"
                        />
                      )}
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={idx === visual.nodes.length - 1 ? 4.5 : node.isPeak ? 4 : 2.8}
                        fill={idx === visual.nodes.length - 1 ? '#315CF5' : node.isPeak ? '#D77A43' : '#202522'}
                      />
                    </g>
                  ))}

                  {/* Axis FY ticks */}
                  {visual.fyTicks.map((t, i) => (
                    <text
                      key={t}
                      x={28 + i * 168}
                      y={328}
                      textAnchor={i === 0 ? 'start' : i === 3 ? 'end' : 'middle'}
                      fill="#85877F"
                      fontSize="10"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      FY {t}
                    </text>
                  ))}
                </svg>

                {/* Minimal editorial caption inside visual frame */}
                <div className="mt-2 pt-3 rule-t flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                  <div className="flex items-center gap-4 text-[#5C5E57]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-[2px] w-3 bg-[#315CF5]" /> Total GST
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-[1.5px] w-3 border-t border-dashed border-[#176B50]" /> Structural core
                    </span>
                  </div>
                  {latestRecord && (
                    <span className="text-[#202522] tabular-nums">
                      {latestRecord.monthLabel}: {formatCroreShort(latestRecord.total)} Cr
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
