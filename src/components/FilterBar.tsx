import React from 'react';
import { RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import type { FinancialYear, FilterState, TaxComponentKey } from '../types/tax';
import {
  ALL_INDIA,
  DEFAULT_FINANCIAL_YEAR,
  FINANCIAL_YEARS,
  FISCAL_MONTHS,
  STATE_NAMES,
} from '../data/gstDataset';

interface FilterBarProps {
  filters: FilterState;
  onChange: (next: FilterState) => void;
  onReset: () => void;
}

const TAX_COMPONENTS: Array<{ key: TaxComponentKey; label: string }> = [
  { key: 'ALL', label: 'All GST' },
  { key: 'CGST', label: 'CGST' },
  { key: 'SGST', label: 'SGST' },
  { key: 'IGST', label: 'IGST' },
  { key: 'CESS', label: 'Cess' },
];

export const FilterBar: React.FC<FilterBarProps> = ({ filters, onChange, onReset }) => {
  const isDefault =
    filters.state === ALL_INDIA &&
    filters.financialYear === DEFAULT_FINANCIAL_YEAR &&
    filters.taxComponent === 'ALL' &&
    filters.monthStart === 0 &&
    filters.monthEnd === 11;

  const activeChips: Array<{ id: string; label: string; clear: () => void }> = [];
  if (filters.state !== ALL_INDIA) {
    activeChips.push({
      id: 'state',
      label: filters.state,
      clear: () => onChange({ ...filters, state: ALL_INDIA }),
    });
  }
  if (filters.financialYear !== DEFAULT_FINANCIAL_YEAR) {
    activeChips.push({
      id: 'fy',
      label: filters.financialYear,
      clear: () => onChange({ ...filters, financialYear: DEFAULT_FINANCIAL_YEAR }),
    });
  }
  if (filters.taxComponent !== 'ALL') {
    activeChips.push({
      id: 'comp',
      label: filters.taxComponent,
      clear: () => onChange({ ...filters, taxComponent: 'ALL' }),
    });
  }
  if (filters.monthStart !== 0 || filters.monthEnd !== 11) {
    activeChips.push({
      id: 'range',
      label: `${FISCAL_MONTHS[filters.monthStart]}–${FISCAL_MONTHS[filters.monthEnd]}`,
      clear: () => onChange({ ...filters, monthStart: 0, monthEnd: 11 }),
    });
  }

  return (
    <div
      id="filters"
      className="bg-[#ECE9E1]/65 rule-b"
      role="region"
      aria-label="Global revenue filters"
    >
      <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12 py-4">
        <div className="flex flex-col xl:flex-row xl:items-center gap-4 xl:justify-between">
          {/* Controls row */}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.16em] text-[#5C5E57]">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Scope</span>
            </div>

            {/* State */}
            <label className="flex items-center gap-2 text-[12px] text-[#5C5E57]">
              <span className="sr-only">State</span>
              <select
                value={filters.state}
                onChange={(e) => onChange({ ...filters, state: e.target.value })}
                aria-label="Filter by state"
                className="bg-transparent border-b border-[#202522]/25 py-1 pr-2 text-[13px] font-medium text-[#202522] cursor-pointer hover:border-[#202522]"
              >
                {STATE_NAMES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </label>

            {/* Financial Year */}
            <label className="flex items-center gap-2 text-[12px] text-[#5C5E57]">
              <span className="sr-only">Financial year</span>
              <select
                value={filters.financialYear}
                onChange={(e) =>
                  onChange({ ...filters, financialYear: e.target.value as FinancialYear })
                }
                aria-label="Filter by financial year"
                className="bg-transparent border-b border-[#202522]/25 py-1 pr-2 text-[13px] font-medium text-[#202522] cursor-pointer hover:border-[#202522]"
              >
                {[...FINANCIAL_YEARS].reverse().map((fy) => (
                  <option key={fy} value={fy}>
                    {fy}
                  </option>
                ))}
              </select>
            </label>

            {/* Fiscal Month Date Range */}
            <div className="flex items-center gap-1.5 text-[12px] text-[#5C5E57]">
              <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#85877F] mr-1">
                Months
              </span>
              <select
                value={filters.monthStart}
                aria-label="Start month"
                onChange={(e) => {
                  const start = Number(e.target.value);
                  onChange({
                    ...filters,
                    monthStart: start,
                    monthEnd: Math.max(start, filters.monthEnd),
                  });
                }}
                className="bg-transparent border-b border-[#202522]/25 py-1 text-[13px] font-medium text-[#202522] cursor-pointer"
              >
                {FISCAL_MONTHS.map((m, idx) => (
                  <option key={`s-${m}`} value={idx}>
                    {m}
                  </option>
                ))}
              </select>
              <span className="text-[#85877F]">—</span>
              <select
                value={filters.monthEnd}
                aria-label="End month"
                onChange={(e) => {
                  const end = Number(e.target.value);
                  onChange({
                    ...filters,
                    monthStart: Math.min(filters.monthStart, end),
                    monthEnd: end,
                  });
                }}
                className="bg-transparent border-b border-[#202522]/25 py-1 text-[13px] font-medium text-[#202522] cursor-pointer"
              >
                {FISCAL_MONTHS.map((m, idx) => (
                  <option key={`e-${m}`} value={idx}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Right side: Tax Component selector + Reset */}
          <div className="flex flex-wrap items-center gap-4">
            <div
              className="inline-flex items-center border border-[#202522]/15 bg-[#F5F3EE]"
              role="group"
              aria-label="Tax component filter"
            >
              {TAX_COMPONENTS.map((comp) => {
                const active = filters.taxComponent === comp.key;
                return (
                  <button
                    key={comp.key}
                    type="button"
                    onClick={() => onChange({ ...filters, taxComponent: comp.key })}
                    className={`px-3 py-1.5 text-[11px] font-mono uppercase tracking-[0.08em] transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#202522] text-[#F5F3EE]'
                        : 'text-[#5C5E57] hover:text-[#202522] hover:bg-[#ECE9E1]'
                    }`}
                  >
                    {comp.label}
                  </button>
                );
              })}
            </div>

            {!isDefault && (
              <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.1em] text-[#5C5E57] hover:text-[#315CF5] transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Active removable filter tags */}
        {activeChips.length > 0 && (
          <div className="mt-3 pt-2.5 rule-t flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#85877F]">
              Active:
            </span>
            {activeChips.map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={chip.clear}
                className="inline-flex items-center gap-1.5 bg-[#F5F3EE] border border-[#202522]/15 px-2.5 py-0.5 text-[11px] text-[#202522] hover:border-[#D77A43] transition-colors cursor-pointer"
                title={`Clear ${chip.label} filter`}
              >
                <span>{chip.label}</span>
                <X className="h-3 w-3 text-[#85877F]" />
              </button>
            ))}
            <button
              type="button"
              onClick={onReset}
              className="ml-1 text-[11px] underline underline-offset-2 text-[#5C5E57] hover:text-[#202522] cursor-pointer"
            >
              Clear all
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
