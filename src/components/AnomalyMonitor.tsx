import React, { useMemo, useState } from 'react';
import { AlertTriangle, ArrowUpRight, Download, ShieldAlert } from 'lucide-react';
import type { AnomalySeverity, DetectedAnomaly, FilterState } from '../types/tax';
import { formatCrore, formatPercent } from '../lib/formatters';
import { downloadAnomaliesCsv } from '../lib/exportUtils';

interface AnomalyMonitorProps {
  anomalies: DetectedAnomaly[];
  filters: FilterState;
  onSelectAnomaly: (anomaly: DetectedAnomaly) => void;
  onToast: (message: string) => void;
}

const SEVERITY_OPTIONS: Array<'All' | AnomalySeverity> = ['All', 'High', 'Medium', 'Low'];

const SEVERITY_STYLES: Record<AnomalySeverity, string> = {
  High: 'border-[#D77A43]/60 text-[#F4A26F] bg-[#D77A43]/15',
  Medium: 'border-[#E5C07B]/45 text-[#E5C07B] bg-[#E5C07B]/10',
  Low: 'border-[#9BA09B]/35 text-[#C5C8C3] bg-white/5',
};

export const AnomalyMonitor: React.FC<AnomalyMonitorProps> = ({
  anomalies,
  filters,
  onSelectAnomaly,
  onToast,
}) => {
  const [severityFilter, setSeverityFilter] = useState<'All' | AnomalySeverity>('All');

  const counts = useMemo(() => {
    return {
      All: anomalies.length,
      High: anomalies.filter((a) => a.severity === 'High').length,
      Medium: anomalies.filter((a) => a.severity === 'Medium').length,
      Low: anomalies.filter((a) => a.severity === 'Low').length,
    };
  }, [anomalies]);

  const visibleAnomalies = useMemo(() => {
    if (severityFilter === 'All') return anomalies;
    return anomalies.filter((a) => a.severity === severityFilter);
  }, [anomalies, severityFilter]);

  const handleExport = () => {
    const file = downloadAnomaliesCsv(visibleAnomalies, filters);
    onToast(`Downloaded ${file}`);
  };

  return (
    <section id="anomalies" className="bg-[#171C24] text-[#F5F3EE] scroll-mt-20">
      <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12 py-18 lg:py-26">
        {/* Header */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-10 rule-dark-b items-end">
          <div className="lg:col-span-7">
            <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#D77A43]">
              03 — Intelligence Monitoring
            </span>
            <h2 className="font-editorial mt-2 text-[clamp(2.2rem,3.8vw,3.5rem)] font-normal tracking-[-0.02em] leading-[1.06] text-[#F5F3EE]">
              Signals worth investigating.
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-[#A7ACA6] max-w-[560px]">
              Multi-method statistical screening across seasonally adjusted monthly revenues using{' '}
              <span className="text-[#F5F3EE]">Z-score</span>,{' '}
              <span className="text-[#F5F3EE]">Interquartile Range (IQR)</span>,{' '}
              <span className="text-[#F5F3EE]">Isolation Forest</span>, and tax composition shift
              analysis.
            </p>
          </div>

          <div className="lg:col-span-5 flex flex-wrap lg:justify-end items-center gap-3">
            {/* Severity Filter */}
            <div className="inline-flex border border-white/15 bg-white/[0.03]" role="group" aria-label="Filter anomalies by severity">
              {SEVERITY_OPTIONS.map((sev) => {
                const active = severityFilter === sev;
                return (
                  <button
                    key={sev}
                    type="button"
                    onClick={() => setSeverityFilter(sev)}
                    className={`px-3 py-1.5 text-[11px] font-mono uppercase tracking-[0.1em] transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#F5F3EE] text-[#171C24]'
                        : 'text-[#A7ACA6] hover:text-[#F5F3EE]'
                    }`}
                  >
                    {sev} ({counts[sev]})
                  </button>
                );
              })}
            </div>

            {visibleAnomalies.length > 0 && (
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex items-center gap-1.5 border border-white/18 px-3 py-1.5 text-[11px] font-mono uppercase tracking-[0.1em] text-[#D7D9D4] hover:border-white/50 hover:text-white transition-colors cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                CSV
              </button>
            )}
          </div>
        </div>

        {/* Summary methodology strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 py-7 rule-dark-b">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-[#8E948E]">
              Total Signals
            </p>
            <p className="font-editorial mt-1.5 text-[2.2rem] leading-none text-[#F5F3EE] tabular-nums">
              {anomalies.length}
            </p>
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-[#8E948E]">
              High Severity
            </p>
            <p className="font-editorial mt-1.5 text-[2.2rem] leading-none text-[#D77A43] tabular-nums">
              {counts.High}
            </p>
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-[#8E948E]">
              Active Scope
            </p>
            <p className="mt-2.5 text-[14px] text-[#F5F3EE] font-medium">
              {filters.state} · {filters.financialYear}
            </p>
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-[#8E948E]">
              Detection Engine
            </p>
            <p className="mt-2.5 text-[13px] text-[#A7ACA6]">
              Z-Score · IQR · Isolation Forest
            </p>
          </div>
        </div>

        {/* Anomaly Table / Ledger */}
        {visibleAnomalies.length === 0 ? (
          <div className="my-10 border border-dashed border-white/15 px-6 py-14 text-center">
            <ShieldAlert className="mx-auto h-6 w-6 text-[#8E948E] mb-3" />
            <p className="text-[15px] text-[#E6E4DE]">
              No statistical anomalies detected for {filters.state} in {filters.financialYear}
              {severityFilter !== 'All' ? ` at ${severityFilter} severity` : ''}.
            </p>
            <p className="mt-1.5 text-[13px] text-[#8E948E]">
              {severityFilter !== 'All'
                ? 'Try switching severity back to All, or select All India to inspect sub-national signals.'
                : 'Try selecting All India or another financial year (e.g. FY 2020-21 or FY 2025-26) to explore notable movements.'}
            </p>
            {severityFilter !== 'All' && (
              <button
                type="button"
                onClick={() => setSeverityFilter('All')}
                className="mt-4 border border-white/25 px-4 py-1.5 text-[11px] font-mono uppercase tracking-[0.12em] text-[#F5F3EE] hover:bg-white/10 cursor-pointer"
              >
                Show all severities
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse">
              <thead>
                <tr className="rule-dark-b text-[10px] font-mono uppercase tracking-[0.14em] text-[#8E948E]">
                  <th className="py-4 pr-4 text-left font-normal">Month</th>
                  <th className="py-4 px-3 text-left font-normal">State</th>
                  <th className="py-4 px-3 text-left font-normal">Component</th>
                  <th className="py-4 px-3 text-right font-normal">Actual</th>
                  <th className="py-4 px-3 text-right font-normal">Expected</th>
                  <th className="py-4 px-3 text-right font-normal">Deviation</th>
                  <th className="py-4 px-3 text-left font-normal">Severity</th>
                  <th className="py-4 pl-3 text-right font-normal">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.08]">
                {visibleAnomalies.map((anomaly) => {
                  const isPos = anomaly.deviationPct >= 0;
                  return (
                    <tr
                      key={anomaly.id}
                      onClick={() => onSelectAnomaly(anomaly)}
                      className="group cursor-pointer transition-colors hover:bg-white/[0.045]"
                    >
                      <td className="py-4 pr-4 font-mono text-[13px] text-[#F5F3EE] whitespace-nowrap">
                        {anomaly.monthLabel}
                      </td>
                      <td className="py-4 px-3 text-[14px] text-[#E6E4DE] font-medium whitespace-nowrap">
                        {anomaly.state}
                      </td>
                      <td className="py-4 px-3">
                        <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#A7ACA6]">
                          {anomaly.component}
                        </span>
                        <span className="ml-2 text-[10px] font-mono text-[#7C827D]">
                          {anomaly.direction}
                        </span>
                      </td>
                      <td className="py-4 px-3 text-right font-mono text-[13px] text-[#F5F3EE] tabular-nums whitespace-nowrap">
                        {formatCrore(anomaly.actualValue, true)}
                      </td>
                      <td className="py-4 px-3 text-right font-mono text-[13px] text-[#9BA09B] tabular-nums whitespace-nowrap">
                        {formatCrore(anomaly.expectedValue, true)}
                      </td>
                      <td
                        className={`py-4 px-3 text-right font-mono text-[13px] font-medium tabular-nums whitespace-nowrap ${
                          isPos ? 'text-[#52C49A]' : 'text-[#E89B6C]'
                        }`}
                      >
                        {formatPercent(anomaly.deviationPct)}
                      </td>
                      <td className="py-4 px-3 whitespace-nowrap">
                        <span
                          className={`inline-block border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] ${
                            SEVERITY_STYLES[anomaly.severity]
                          }`}
                        >
                          {anomaly.severity}
                        </span>
                      </td>
                      <td className="py-4 pl-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectAnomaly(anomaly);
                          }}
                          className="inline-flex items-center gap-1 text-[12px] font-mono text-[#9BA09B] group-hover:text-[#F5F3EE] transition-colors cursor-pointer"
                          aria-label={`Inspect anomaly for ${anomaly.state} in ${anomaly.monthLabel}`}
                        >
                          Open
                          <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Required Transparency Disclaimer */}
        <div className="mt-10 flex items-start gap-3 border-l-2 border-[#D77A43] bg-white/[0.03] px-5 py-4">
          <AlertTriangle className="h-4 w-4 text-[#D77A43] shrink-0 mt-0.5" />
          <p className="text-[13px] leading-relaxed text-[#C5C8C3]">
            <strong className="font-medium text-[#F5F3EE]">Methodological note:</strong>{' '}
            Statistical anomalies indicate unusual patterns and do not establish fraud or
            wrongdoing. Deviations can arise from macroeconomic shocks, annual return
            reconciliations, rate revisions, import timing, or filing-calendar shifts.
          </p>
        </div>
      </div>
    </section>
  );
};
