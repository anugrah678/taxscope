import React from 'react';
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  FilterState,
  StateContributionItem,
  TaxComponentKey,
  TaxCompositionItem,
} from '../types/tax';
import { ALL_INDIA } from '../data/gstDataset';
import { formatCrore, formatCroreShort, formatPercent } from '../lib/formatters';

interface TaxCompositionProps {
  filters: FilterState;
  composition: TaxCompositionItem[];
  stateContributions: StateContributionItem[];
  onSelectComponent: (component: TaxComponentKey) => void;
  onSelectState: (state: string) => void;
}

export const TaxComposition: React.FC<TaxCompositionProps> = ({
  filters,
  composition,
  stateContributions,
  onSelectComponent,
  onSelectState,
}) => {
  const totalCompSum = composition.reduce((s, c) => s + c.value, 0);
  const topStates = stateContributions.slice(0, 10);
  const maxStateShare = topStates.length > 0 ? Math.max(...topStates.map((s) => s.sharePct)) : 1;

  return (
    <section className="bg-[#F5F3EE] rule-b">
      <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12 pb-20 pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-0 pt-10 rule-t">
          {/* Left: Tax Composition (CGST / SGST / IGST / Cess) */}
          <div className="lg:col-span-6 lg:pr-12 lg:rule-r">
            <div className="flex items-end justify-between gap-4">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#85877F]">
                  Structure
                </span>
                <h3 className="font-editorial mt-1 text-[1.95rem] font-normal leading-tight text-[#202522]">
                  Tax composition
                </h3>
              </div>
              <span className="text-[11px] font-mono text-[#85877F]">
                Click component to filter
              </span>
            </div>

            {/* Proportional stacked horizontal ribbon */}
            <div className="mt-7 flex h-11 w-full overflow-hidden" role="img" aria-label="Tax component share bar">
              {composition.map((item) => {
                const isActive =
                  filters.taxComponent === 'ALL' || filters.taxComponent === item.component;
                return (
                  <button
                    key={item.component}
                    type="button"
                    onClick={() =>
                      onSelectComponent(
                        filters.taxComponent === item.component ? 'ALL' : item.component
                      )
                    }
                    style={{
                      width: `${Math.max(item.sharePct, 0.5)}%`,
                      backgroundColor: item.color,
                      opacity: isActive ? 1 : 0.25,
                    }}
                    className="h-full transition-opacity duration-200 hover:opacity-90 cursor-pointer relative group border-r border-[#F5F3EE]/80 last:border-r-0"
                    title={`${item.label}: ${item.sharePct.toFixed(1)}% (${formatCrore(item.value, true)})`}
                  >
                    {item.sharePct >= 11 && (
                      <span className="text-[10px] font-mono uppercase tracking-[0.1em] text-[#F5F3EE]">
                        {item.label}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Bar Chart comparison */}
            <div className="mt-6 h-[195px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={composition}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 4, bottom: 0 }}
                  barSize={18}
                >
                  <XAxis
                    type="number"
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => formatCroreShort(v)}
                    tick={{ fill: '#85877F', fontSize: 10, fontFamily: 'JetBrains Mono, monospace' }}
                  />
                  <YAxis
                    type="category"
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    width={46}
                    tick={{ fill: '#202522', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(32,37,34,0.04)' }}
                    content={({ active, payload }) => {
                      if (!active || !payload || !payload.length) return null;
                      const d = payload[0].payload as TaxCompositionItem;
                      return (
                        <div className="bg-[#171C24] text-[#F5F3EE] px-3.5 py-2.5 text-[12px] shadow-lg">
                          <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#9BA09B]">
                            {d.fullName}
                          </div>
                          <div className="mt-1 font-medium tabular-nums">
                            {formatCrore(d.value, false)} ({d.sharePct.toFixed(1)}%)
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Bar
                    dataKey="value"
                    onClick={(data) => {
                      const payload = data?.payload as TaxCompositionItem | undefined;
                      if (payload?.component) {
                        const key = payload.component as TaxComponentKey;
                        onSelectComponent(filters.taxComponent === key ? 'ALL' : key);
                      }
                    }}
                    className="cursor-pointer"
                  >
                    {composition.map((item) => {
                      const active =
                        filters.taxComponent === 'ALL' || filters.taxComponent === item.component;
                      return (
                        <Cell
                          key={item.component}
                          fill={item.color}
                          fillOpacity={active ? 1 : 0.28}
                        />
                      );
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Component Editorial Table */}
            <div className="mt-4 divide-y divide-[#202522]/12 rule-t">
              {composition.map((item) => {
                const isSelected = filters.taxComponent === item.component;
                return (
                  <button
                    key={item.component}
                    type="button"
                    onClick={() => onSelectComponent(isSelected ? 'ALL' : item.component)}
                    className={`w-full py-3.5 flex items-center justify-between gap-4 text-left transition-colors cursor-pointer ${
                      isSelected ? 'bg-[#ECE9E1]/80 px-2.5 -mx-2.5' : 'hover:bg-[#ECE9E1]/40 px-1.5 -mx-1.5'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="h-2.5 w-2.5 shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <div className="min-w-0">
                        <span className="font-mono text-[12px] font-medium text-[#202522]">
                          {item.label}
                        </span>
                        <span className="ml-2 text-[12px] text-[#85877F] hidden sm:inline">
                          {item.fullName}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-5 shrink-0 tabular-nums">
                      <span className="text-[13px] font-medium text-[#202522]">
                        {formatCrore(item.value, true)}
                      </span>
                      <span className="w-12 text-right font-mono text-[12px] text-[#5C5E57]">
                        {item.sharePct.toFixed(1)}%
                      </span>
                      <span
                        className={`w-14 text-right font-mono text-[11px] ${
                          item.yoyGrowthPct === null
                            ? 'text-[#85877F]'
                            : item.yoyGrowthPct >= 0
                            ? 'text-[#176B50]'
                            : 'text-[#D77A43]'
                        }`}
                      >
                        {formatPercent(item.yoyGrowthPct)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-[11px] font-mono text-[#85877F]">
              Sum of components: {formatCrore(totalCompSum, false)} ({filters.state}, {filters.financialYear})
            </p>
          </div>

          {/* Right: Revenue Contribution by State */}
          <div className="lg:col-span-6 lg:pl-12">
            <div className="flex items-end justify-between gap-4">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#85877F]">
                  Geography · {filters.financialYear}
                </span>
                <h3 className="font-editorial mt-1 text-[1.95rem] font-normal leading-tight text-[#202522]">
                  Contribution by state
                </h3>
              </div>
              {filters.state !== ALL_INDIA && (
                <button
                  type="button"
                  onClick={() => onSelectState(ALL_INDIA)}
                  className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#315CF5] hover:underline underline-offset-4 cursor-pointer"
                >
                  Reset to All India
                </button>
              )}
            </div>

            <div className="mt-6 flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.14em] text-[#85877F] pb-2 rule-b">
              <span>Top 10 States ({filters.taxComponent === 'ALL' ? 'Total GST' : filters.taxComponent})</span>
              <span>Share / YoY</span>
            </div>

            <div className="divide-y divide-[#202522]/10">
              {topStates.map((st, idx) => {
                const isSelected = filters.state === st.state;
                const widthPct = maxStateShare > 0 ? (st.sharePct / maxStateShare) * 100 : 0;
                return (
                  <button
                    key={st.state}
                    type="button"
                    onClick={() => onSelectState(isSelected ? ALL_INDIA : st.state)}
                    className={`w-full py-2.5 text-left transition-colors cursor-pointer group ${
                      isSelected ? 'bg-[#315CF5]/8 px-2.5 -mx-2.5' : 'hover:bg-[#ECE9E1]/50 px-1.5 -mx-1.5'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-5 font-mono text-[10px] text-[#85877F] tabular-nums">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span
                          className={`text-[13px] truncate ${
                            isSelected ? 'font-semibold text-[#315CF5]' : 'font-medium text-[#202522]'
                          }`}
                        >
                          {st.state}
                        </span>
                        <span className="hidden sm:inline font-mono text-[10px] text-[#85877F] tabular-nums">
                          {formatCrore(st.value, true)}
                        </span>
                      </div>

                      <div className="flex items-center gap-4 shrink-0 tabular-nums font-mono">
                        <span className="text-[12px] text-[#202522] w-11 text-right">
                          {st.sharePct.toFixed(1)}%
                        </span>
                        <span
                          className={`text-[11px] w-14 text-right ${
                            st.yoyGrowthPct === null
                              ? 'text-[#85877F]'
                              : st.yoyGrowthPct >= 0
                              ? 'text-[#176B50]'
                              : 'text-[#D77A43]'
                          }`}
                        >
                          {formatPercent(st.yoyGrowthPct)}
                        </span>
                      </div>
                    </div>

                    {/* Hairline progress meter */}
                    <div className="mt-1.5 ml-8 h-[3px] w-[calc(100%-2rem)] bg-[#202522]/8 overflow-hidden">
                      <div
                        className="h-full transition-all duration-300"
                        style={{
                          width: `${widthPct}%`,
                          backgroundColor: isSelected ? '#315CF5' : '#202522',
                          opacity: isSelected ? 1 : 0.72,
                        }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-[11px] font-mono text-[#85877F]">
              Remaining share includes 4 other major states and Other States & UTs.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
