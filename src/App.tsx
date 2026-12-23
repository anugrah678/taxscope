import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import type {
  DataSourceMetadata,
  DetectedAnomaly,
  FilterState,
  ForecastHorizon,
  MonthlyGstRecord,
} from './types/tax';
import { ALL_INDIA, DEFAULT_FINANCIAL_YEAR } from './data/gstDataset';
import { localDemoRepository } from './services/apiClient';
import {
  buildMonthlyTrendData,
  buildYearlyTrendData,
  computeOverviewMetrics,
  computeStateContributions,
  computeTaxComposition,
  getFilteredRecords,
  getStateHistoricalSeries,
} from './lib/analytics';
import { detectAnomalies } from './lib/anomalyDetection';
import { generateForecast } from './lib/forecasting';
import { generateInsights } from './lib/insights';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { FilterBar } from './components/FilterBar';
import { RevenueOverview } from './components/RevenueOverview';
import { RevenueTrendChart } from './components/RevenueTrendChart';
import { TaxComposition } from './components/TaxComposition';
import { AnomalyMonitor } from './components/AnomalyMonitor';
import { AnomalyDetail } from './components/AnomalyDetail';
import { ForecastSection } from './components/ForecastSection';
import { InsightsSection } from './components/InsightsSection';
import { DataSources } from './components/DataSources';
import { Footer } from './components/Footer';

const DEFAULT_FILTERS: FilterState = {
  state: ALL_INDIA,
  financialYear: DEFAULT_FINANCIAL_YEAR,
  taxComponent: 'ALL',
  monthStart: 0,
  monthEnd: 11,
};

export function App() {
  const [records, setRecords] = useState<MonthlyGstRecord[]>([]);
  const [metadata, setMetadata] = useState<DataSourceMetadata | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [horizon, setHorizon] = useState<ForecastHorizon>(6);
  const [selectedAnomaly, setSelectedAnomaly] = useState<DetectedAnomaly | null>(null);
  const [activeSection, setActiveSection] = useState<string>('overview');
  const [toast, setToast] = useState<string | null>(null);

  // Load dataset through the repository abstraction
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [data, meta] = await Promise.all([
          localDemoRepository.getRecords(),
          localDemoRepository.getMetadata(),
        ]);
        if (!active) return;
        setRecords(data);
        setMetadata(meta);
        setLoading(false);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Failed to load revenue dataset.');
        setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Track active nav section on scroll
  useEffect(() => {
    if (loading || error) return;
    const sectionIds = ['overview', 'revenue-analysis', 'anomalies', 'forecast', 'insights'];
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: [0.1, 0.35, 0.6] }
    );
    sectionIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [loading, error]);

  // Toast auto-dismiss
  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  const navigateTo = useCallback((sectionId: string) => {
    if (sectionId === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  // Derived analytical computations — 100% reactive to active filters
  const heroHistory = useMemo(
    () => (records.length ? getStateHistoricalSeries(filters.state, records) : []),
    [records, filters.state]
  );

  const filteredRecords = useMemo(
    () => (records.length ? getFilteredRecords(filters, records) : []),
    [records, filters]
  );

  const anomalies = useMemo(
    () => (records.length ? detectAnomalies(filters, records) : []),
    [records, filters]
  );

  const highSeverityCount = useMemo(
    () => anomalies.filter((a) => a.severity === 'High').length,
    [anomalies]
  );

  const overview = useMemo(
    () => computeOverviewMetrics(filters, anomalies.length, highSeverityCount, records),
    [filters, anomalies.length, highSeverityCount, records]
  );

  const monthlyTrend = useMemo(
    () => (records.length ? buildMonthlyTrendData(filters, records) : []),
    [filters, records]
  );

  const yearlyTrend = useMemo(
    () => (records.length ? buildYearlyTrendData(filters, records) : []),
    [filters, records]
  );

  const composition = useMemo(
    () => (records.length ? computeTaxComposition(filters, records) : []),
    [filters, records]
  );

  const stateContributions = useMemo(
    () =>
      records.length
        ? computeStateContributions(
            filters.financialYear,
            filters.taxComponent,
            filters.monthStart,
            filters.monthEnd,
            records
          )
        : [],
    [records, filters.financialYear, filters.taxComponent, filters.monthStart, filters.monthEnd]
  );

  const forecast = useMemo(
    () =>
      records.length
        ? generateForecast(filters.state, filters.taxComponent, horizon, records)
        : {
            points: [],
            horizon,
            predictedTotal: 0,
            comparableHistoricalTotal: 0,
            expectedGrowthPct: null,
            evaluation: {
              modelName: 'Seasonal Damped Trend',
              baselineName: 'Seasonal Naive (t − 12)',
              holdoutMonths: 0,
              mae: 0,
              rmse: 0,
              mape: null,
              baselineMae: 0,
              baselineRmse: 0,
              baselineMape: null,
              improvementOverBaselinePct: null,
            },
            canForecast: false,
          },
    [records, filters.state, filters.taxComponent, horizon]
  );

  const insights = useMemo(
    () => generateInsights(filters, overview, composition, stateContributions, anomalies),
    [filters, overview, composition, stateContributions, anomalies]
  );

  const handleResetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
    showToast('Filters reset to All India · FY 2025-26.');
  }, [showToast]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5F3EE] flex flex-col items-center justify-center px-6">
        <div className="font-mono text-[14px] tracking-[0.26em] text-[#202522]">TAXSCOPE</div>
        <div className="mt-4 w-48 h-[1px] bg-[#202522]/15 overflow-hidden relative">
          <div className="h-full w-1/2 bg-[#315CF5] animate-pulse" />
        </div>
        <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.14em] text-[#85877F]">
          Initialising fiscal panel…
        </p>
      </div>
    );
  }

  if (error || !metadata) {
    return (
      <div className="min-h-screen bg-[#F5F3EE] flex flex-col items-center justify-center px-6 text-center">
        <AlertCircle className="h-8 w-8 text-[#D77A43] mb-3" />
        <h1 className="font-editorial text-[2rem] text-[#202522]">Unable to load data panel</h1>
        <p className="mt-2 max-w-[420px] text-[14px] text-[#5C5E57]">
          {error ?? 'Metadata is currently unavailable.'}
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-6 bg-[#202522] text-[#F5F3EE] px-5 py-2.5 text-[12px] font-mono uppercase tracking-[0.12em] cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F3EE] text-[#202522]">
      <Header activeSection={activeSection} onNavigate={navigateTo} />

      <main>
        <Hero
          selectedState={filters.state}
          selectedYear={filters.financialYear}
          records={heroHistory}
          onStateChange={(state) => setFilters((prev) => ({ ...prev, state }))}
          onYearChange={(financialYear) => setFilters((prev) => ({ ...prev, financialYear }))}
          onAnalyse={() => navigateTo('overview')}
        />

        <FilterBar filters={filters} onChange={setFilters} onReset={handleResetFilters} />

        <RevenueOverview
          metrics={overview}
          filters={filters}
          onInspectAnomalies={() => navigateTo('anomalies')}
        />

        <RevenueTrendChart
          filters={filters}
          monthlyData={monthlyTrend}
          yearlyData={yearlyTrend}
          overview={overview}
          onFilterChange={setFilters}
          onToast={showToast}
        />

        <TaxComposition
          filters={filters}
          composition={composition}
          stateContributions={stateContributions}
          onSelectComponent={(taxComponent) => setFilters((prev) => ({ ...prev, taxComponent }))}
          onSelectState={(state) => setFilters((prev) => ({ ...prev, state }))}
        />

        <AnomalyMonitor
          anomalies={anomalies}
          filters={filters}
          onSelectAnomaly={setSelectedAnomaly}
          onToast={showToast}
        />

        <ForecastSection
          filters={filters}
          horizon={horizon}
          forecast={forecast}
          onHorizonChange={setHorizon}
          onToast={showToast}
        />

        <InsightsSection insights={insights} />

        <DataSources
          metadata={metadata}
          filters={filters}
          filteredRecords={filteredRecords}
          overview={overview}
          composition={composition}
          anomalies={anomalies}
          insights={insights}
          forecast={forecast}
          onToast={showToast}
        />
      </main>

      <Footer onNavigate={navigateTo} />

      <AnomalyDetail anomaly={selectedAnomaly} onClose={() => setSelectedAnomaly(null)} />

      {/* Subtle status toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 bg-[#171C24] text-[#F5F3EE] px-4 py-3 text-[12px] font-mono shadow-xl border border-white/12"
        >
          <CheckCircle2 className="h-4 w-4 text-[#52C49A] shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

export default App;
