import React from 'react';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import type {
  AnalyticalInsight,
  DataSourceMetadata,
  DetectedAnomaly,
  FilterState,
  ForecastResult,
  MonthlyGstRecord,
  OverviewMetrics,
  TaxCompositionItem,
} from '../types/tax';
import {
  downloadAnomaliesCsv,
  downloadExecutiveBriefHtml,
  downloadFilteredCsv,
  downloadSummaryCsv,
} from '../lib/exportUtils';

interface DataSourcesProps {
  metadata: DataSourceMetadata;
  filters: FilterState;
  filteredRecords: MonthlyGstRecord[];
  overview: OverviewMetrics;
  composition: TaxCompositionItem[];
  anomalies: DetectedAnomaly[];
  insights: AnalyticalInsight[];
  forecast: ForecastResult;
  onToast: (message: string) => void;
}

export const DataSources: React.FC<DataSourcesProps> = ({
  metadata,
  filters,
  filteredRecords,
  overview,
  composition,
  anomalies,
  insights,
  forecast,
  onToast,
}) => {
  const handleMonthlyCsv = () => {
    const fn = downloadFilteredCsv(filteredRecords, filters);
    onToast(`Downloaded ${fn}`);
  };

  const handleSummaryCsv = () => {
    const fn = downloadSummaryCsv(filters, overview, composition, anomalies, forecast);
    onToast(`Downloaded ${fn}`);
  };

  const handleAnomaliesCsv = () => {
    const fn = downloadAnomaliesCsv(anomalies, filters);
    onToast(`Downloaded ${fn}`);
  };

  const handleBriefHtml = () => {
    const fn = downloadExecutiveBriefHtml(
      filters,
      overview,
      composition,
      insights,
      anomalies,
      forecast
    );
    onToast(`Downloaded ${fn}`);
  };

  return (
    <section id="data-sources" className="bg-[#F5F3EE] scroll-mt-20">
      <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12 py-16 lg:py-22">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-0">
          {/* Left: Transparency & Sources */}
          <div className="lg:col-span-7 lg:pr-12 lg:rule-r">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#85877F]">
                06 — Transparency & Governance
              </span>
              <span className="inline-flex items-center gap-1.5 border border-[#D77A43]/45 bg-[#D77A43]/10 px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#9A4E1F]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#D77A43]" />
                {metadata.status}
              </span>
            </div>

            <h2 className="font-editorial mt-2 text-[clamp(1.9rem,3vw,2.6rem)] font-normal tracking-[-0.02em] leading-[1.1] text-[#202522]">
              Data sources & limitations.
            </h2>

            <dl className="mt-7 divide-y divide-[#202522]/12 text-[13.5px]">
              <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1">
                <dt className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#85877F]">
                  Dataset
                </dt>
                <dd className="sm:col-span-2 text-[#202522] font-medium">
                  {metadata.datasetName}
                </dd>
              </div>
              <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1">
                <dt className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#85877F]">
                  Organisation
                </dt>
                <dd className="sm:col-span-2 text-[#5C5E57]">{metadata.sourceOrganisation}</dd>
              </div>
              <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1">
                <dt className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#85877F]">
                  Coverage
                </dt>
                <dd className="sm:col-span-2 text-[#202522]">
                  {metadata.coverage} ({metadata.recordCount.toLocaleString('en-IN')} rows)
                </dd>
              </div>
              <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1">
                <dt className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#85877F]">
                  Frequency
                </dt>
                <dd className="sm:col-span-2 text-[#5C5E57]">{metadata.frequency}</dd>
              </div>
              <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1">
                <dt className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#85877F]">
                  Last Updated
                </dt>
                <dd className="sm:col-span-2 font-mono text-[12px] text-[#5C5E57]">
                  {metadata.lastUpdated}
                </dd>
              </div>
              <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1">
                <dt className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#85877F]">
                  Schema Refs
                </dt>
                <dd className="sm:col-span-2 text-[#5C5E57]">
                  <ul className="space-y-1">
                    {metadata.referencePublications.map((ref) => (
                      <li key={ref}>— {ref}</li>
                    ))}
                  </ul>
                </dd>
              </div>
            </dl>

            <div className="mt-6 pt-5 rule-t">
              <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-[#85877F] mb-2">
                Known Limitations
              </p>
              <ul className="space-y-1.5 text-[12.5px] leading-relaxed text-[#5C5E57]">
                {metadata.limitations.map((item) => (
                  <li key={item}>· {item}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Right: Downloads & Reporting */}
          <div className="lg:col-span-5 lg:pl-12 flex flex-col justify-between">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#85877F]">
                Export & Reporting
              </span>
              <h3 className="font-editorial mt-2 text-[1.95rem] font-normal leading-tight text-[#202522]">
                Take the filtered brief.
              </h3>
              <p className="mt-2.5 text-[14px] leading-relaxed text-[#5C5E57]">
                All downloads reflect your active scope:{' '}
                <strong className="font-medium text-[#202522]">{filters.state}</strong>,{' '}
                <strong className="font-medium text-[#202522]">{filters.financialYear}</strong>,{' '}
                <strong className="font-medium text-[#202522]">{filters.taxComponent}</strong>.
              </p>

              <div className="mt-7 divide-y divide-[#202522]/14 rule-t rule-b">
                <button
                  type="button"
                  onClick={handleMonthlyCsv}
                  className="w-full py-4 flex items-center justify-between gap-4 text-left group hover:bg-[#ECE9E1]/50 px-2 -mx-2 transition-colors cursor-pointer"
                >
                  <div className="flex items-start gap-3">
                    <FileSpreadsheet className="h-4 w-4 text-[#176B50] mt-1 shrink-0" />
                    <div>
                      <p className="text-[14px] font-medium text-[#202522]">
                        Filtered Monthly Data (CSV)
                      </p>
                      <p className="text-[12px] text-[#85877F]">
                        {filteredRecords.length} rows with CGST, SGST, IGST, Cess & YoY delta
                      </p>
                    </div>
                  </div>
                  <Download className="h-4 w-4 text-[#85877F] group-hover:text-[#315CF5] shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={handleSummaryCsv}
                  className="w-full py-4 flex items-center justify-between gap-4 text-left group hover:bg-[#ECE9E1]/50 px-2 -mx-2 transition-colors cursor-pointer"
                >
                  <div className="flex items-start gap-3">
                    <FileSpreadsheet className="h-4 w-4 text-[#315CF5] mt-1 shrink-0" />
                    <div>
                      <p className="text-[14px] font-medium text-[#202522]">
                        Revenue & Model Summary (CSV)
                      </p>
                      <p className="text-[12px] text-[#85877F]">
                        KPI snapshot, tax shares, anomaly count & forecast evaluation
                      </p>
                    </div>
                  </div>
                  <Download className="h-4 w-4 text-[#85877F] group-hover:text-[#315CF5] shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={handleAnomaliesCsv}
                  disabled={anomalies.length === 0}
                  className="w-full py-4 flex items-center justify-between gap-4 text-left group hover:bg-[#ECE9E1]/50 px-2 -mx-2 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <div className="flex items-start gap-3">
                    <FileSpreadsheet className="h-4 w-4 text-[#D77A43] mt-1 shrink-0" />
                    <div>
                      <p className="text-[14px] font-medium text-[#202522]">
                        Anomaly Signals Log (CSV)
                      </p>
                      <p className="text-[12px] text-[#85877F]">
                        {anomalies.length} flagged signal{anomalies.length === 1 ? '' : 's'} with Z-score & Isolation scores
                      </p>
                    </div>
                  </div>
                  <Download className="h-4 w-4 text-[#85877F] group-hover:text-[#315CF5] shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={handleBriefHtml}
                  className="w-full py-4 flex items-center justify-between gap-4 text-left group hover:bg-[#ECE9E1]/50 px-2 -mx-2 transition-colors cursor-pointer"
                >
                  <div className="flex items-start gap-3">
                    <FileText className="h-4 w-4 text-[#202522] mt-1 shrink-0" />
                    <div>
                      <p className="text-[14px] font-medium text-[#202522]">
                        Executive Research Brief (HTML)
                      </p>
                      <p className="text-[12px] text-[#85877F]">
                        Printable single-page editorial summary ready for PDF export
                      </p>
                    </div>
                  </div>
                  <Download className="h-4 w-4 text-[#85877F] group-hover:text-[#315CF5] shrink-0" />
                </button>
              </div>
            </div>

            <div className="mt-8 bg-[#ECE9E1]/65 p-4 text-[11.5px] font-mono text-[#5C5E57] leading-relaxed">
              Architecture ready for backend migration: repository interface wired in{' '}
              <span className="text-[#202522]">src/services/apiClient.ts</span> for FastAPI /
              Pandas / Scikit-learn / Statsmodels / MySQL endpoints.
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
