import type {
  AnalyticalInsight,
  DetectedAnomaly,
  FilterState,
  ForecastResult,
  MonthlyGstRecord,
  OverviewMetrics,
  TaxCompositionItem,
} from '../types/tax';
import { formatCrore, formatPercent, sanitizeFilenameSegment } from './formatters';

function escapeCsvCell(val: string | number | null | undefined): string {
  if (val === null || val === undefined) return '';
  const str = String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerDownload(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadFilteredCsv(records: MonthlyGstRecord[], filters: FilterState): string {
  const headers = [
    'Data Status',
    'State',
    'State Code',
    'Financial Year',
    'Month',
    'Calendar Period',
    'CGST (INR Cr)',
    'SGST (INR Cr)',
    'IGST (INR Cr)',
    'Cess (INR Cr)',
    'Total GST (INR Cr)',
    'Previous Year Total (INR Cr)',
    'YoY Change (%)',
  ];

  const rows = records.map((r) => {
    const yoy =
      r.prevYearTotal && r.prevYearTotal > 0
        ? (((r.total - r.prevYearTotal) / r.prevYearTotal) * 100).toFixed(2)
        : '';
    return [
      'DEMO DATA',
      r.state,
      r.stateCode,
      r.financialYear,
      r.monthLabel,
      r.calendarPeriod,
      r.cgst,
      r.sgst,
      r.igst,
      r.cess,
      r.total,
      r.prevYearTotal ?? '',
      yoy,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  const csv = [headers.join(','), ...rows].join('\n');
  const filename = `taxscope-gst-monthly-${sanitizeFilenameSegment(filters.state)}-${sanitizeFilenameSegment(
    filters.financialYear
  )}-${sanitizeFilenameSegment(filters.taxComponent)}.csv`;
  triggerDownload(csv, filename, 'text/csv;charset=utf-8;');
  return filename;
}

export function downloadSummaryCsv(
  filters: FilterState,
  overview: OverviewMetrics,
  composition: TaxCompositionItem[],
  anomalies: DetectedAnomaly[],
  forecast: ForecastResult
): string {
  const lines: string[] = [
    ['Section', 'Metric', 'Value', 'Notes'].map(escapeCsvCell).join(','),
    ['Metadata', 'Data Status', 'DEMO DATA', 'Illustrative dataset — not official govt filings'].map(escapeCsvCell).join(','),
    ['Filters', 'State', filters.state, ''].map(escapeCsvCell).join(','),
    ['Filters', 'Financial Year', filters.financialYear, overview.effectiveRangeLabel].map(escapeCsvCell).join(','),
    ['Filters', 'Tax Component', filters.taxComponent, ''].map(escapeCsvCell).join(','),
    ['Overview', 'Total Collection (INR Cr)', overview.totalCollection, formatCrore(overview.totalCollection, true)].map(escapeCsvCell).join(','),
    ['Overview', 'YoY Growth (%)', overview.yoyGrowthPct !== null ? overview.yoyGrowthPct.toFixed(2) : 'N/A', ''].map(escapeCsvCell).join(','),
    ['Overview', 'Average Monthly (INR Cr)', Math.round(overview.avgMonthlyCollection), ''].map(escapeCsvCell).join(','),
    ['Overview', 'Highest Month', overview.highestMonth?.label ?? 'N/A', overview.highestMonth ? `${overview.highestMonth.value} Cr` : ''].map(escapeCsvCell).join(','),
    ['Overview', 'Lowest Month', overview.lowestMonth?.label ?? 'N/A', overview.lowestMonth ? `${overview.lowestMonth.value} Cr` : ''].map(escapeCsvCell).join(','),
    ['Overview', 'Detected Anomalies', anomalies.length, `${overview.highSeverityAnomalyCount} high severity`].map(escapeCsvCell).join(','),
  ];

  for (const c of composition) {
    lines.push(
      ['Composition', c.label, c.value, `${c.sharePct.toFixed(2)}% share | YoY ${formatPercent(c.yoyGrowthPct)}`]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  if (forecast.canForecast) {
    lines.push(
      ['Forecast', `${forecast.horizon}-Month Projected Total (INR Cr)`, forecast.predictedTotal, `Expected growth ${formatPercent(forecast.expectedGrowthPct)}`]
        .map(escapeCsvCell)
        .join(',')
    );
    lines.push(
      ['Forecast', 'Model MAE / RMSE / MAPE', `${forecast.evaluation.mae} / ${forecast.evaluation.rmse} / ${forecast.evaluation.mape?.toFixed(2) ?? 'N/A'}%`, `${forecast.evaluation.holdoutMonths}-month holdout vs ${forecast.evaluation.baselineName}`]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  const filename = `taxscope-summary-${sanitizeFilenameSegment(filters.state)}-${sanitizeFilenameSegment(
    filters.financialYear
  )}.csv`;
  triggerDownload(lines.join('\n'), filename, 'text/csv;charset=utf-8;');
  return filename;
}

export function downloadAnomaliesCsv(anomalies: DetectedAnomaly[], filters: FilterState): string {
  const headers = [
    'Data Status',
    'Month',
    'State',
    'Component',
    'Direction',
    'Severity',
    'Actual (INR Cr)',
    'Expected (INR Cr)',
    'Deviation (%)',
    'Z-Score',
    'Isolation Score',
    'Methods Triggered',
    'Explanation',
  ];

  const rows = anomalies.map((a) =>
    [
      'DEMO DATA',
      a.monthLabel,
      a.state,
      a.component,
      a.direction,
      a.severity,
      a.actualValue,
      a.expectedValue,
      a.deviationPct.toFixed(2),
      a.zScore.toFixed(2),
      a.isolationScore.toFixed(3),
      a.methodsTriggered.join(' | '),
      a.reason,
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  const filename = `taxscope-anomalies-${sanitizeFilenameSegment(filters.state)}-${sanitizeFilenameSegment(
    filters.financialYear
  )}.csv`;
  triggerDownload([headers.join(','), ...rows].join('\n'), filename, 'text/csv;charset=utf-8;');
  return filename;
}

export function exportChartSvg(containerId: string, filenameBase: string): boolean {
  const container = document.getElementById(containerId);
  if (!container) return false;
  const svgEl = container.querySelector('svg.recharts-surface') ?? container.querySelector('svg');
  if (!svgEl) return false;

  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  if (!clone.getAttribute('xmlns')) {
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  }
  const rect = svgEl.getBoundingClientRect();
  clone.setAttribute('width', String(Math.round(rect.width || 960)));
  clone.setAttribute('height', String(Math.round(rect.height || 400)));

  // White/ivory backdrop for clean standalone viewing
  const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  bg.setAttribute('width', '100%');
  bg.setAttribute('height', '100%');
  bg.setAttribute('fill', '#F5F3EE');
  clone.insertBefore(bg, clone.firstChild);

  const serializer = new XMLSerializer();
  const svgString = serializer.serializeToString(clone);
  const filename = `${sanitizeFilenameSegment(filenameBase)}.svg`;
  triggerDownload(svgString, filename, 'image/svg+xml;charset=utf-8;');
  return true;
}

export function downloadExecutiveBriefHtml(
  filters: FilterState,
  overview: OverviewMetrics,
  composition: TaxCompositionItem[],
  insights: AnalyticalInsight[],
  anomalies: DetectedAnomaly[],
  forecast: ForecastResult
): string {
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>TAXSCOPE Brief — ${filters.state} (${filters.financialYear})</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: #F5F3EE; color: #202522; max-width: 820px; margin: 40px auto; padding: 0 24px; line-height: 1.5; }
  .tag { font-size: 11px; letter-spacing: 0.14em; text-transform: uppercase; color: #D77A43; font-weight: 600; }
  h1 { font-family: Georgia, serif; font-size: 36px; font-weight: 400; margin: 8px 0 4px; }
  h2 { font-family: Georgia, serif; font-size: 22px; font-weight: 400; border-bottom: 1px solid rgba(32,37,34,0.18); padding-bottom: 6px; margin-top: 32px; }
  .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin: 24px 0; }
  .metric { border-top: 2px solid #202522; padding-top: 10px; }
  .metric .label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #6C6E66; }
  .metric .val { font-size: 22px; font-weight: 500; margin-top: 4px; }
  table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 13px; }
  th, td { text-align: left; padding: 8px 6px; border-bottom: 1px solid rgba(32,37,34,0.12); }
  th { font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #6C6E66; }
  .num { text-align: right; font-variant-numeric: tabular-nums; }
  .note { background: #EAE6DC; padding: 12px 16px; font-size: 12px; margin-top: 28px; border-left: 3px solid #D77A43; }
</style>
</head>
<body>
  <div class="tag">TAXSCOPE · Revenue Intelligence · DEMO DATA</div>
  <h1>${filters.state} — ${filters.financialYear}</h1>
  <p style="color:#6C6E66;margin:0;">Component: ${filters.taxComponent} &middot; Range: ${overview.effectiveRangeLabel} &middot; Generated ${new Date().toLocaleDateString('en-IN')}</p>
  <div class="grid">
    <div class="metric"><div class="label">Total Collection</div><div class="val">${formatCrore(overview.totalCollection, true)}</div></div>
    <div class="metric"><div class="label">YoY Growth</div><div class="val">${formatPercent(overview.yoyGrowthPct)}</div></div>
    <div class="metric"><div class="label">Peak Month</div><div class="val">${overview.highestMonth ? overview.highestMonth.label : '—'}</div></div>
    <div class="metric"><div class="label">Signals Flagged</div><div class="val">${anomalies.length}</div></div>
  </div>
  <h2>Tax Composition</h2>
  <table>
    <thead><tr><th>Component</th><th class="num">Collection</th><th class="num">Share</th><th class="num">YoY</th></tr></thead>
    <tbody>
      ${composition.map((c) => `<tr><td>${c.label} — ${c.fullName}</td><td class="num">${formatCrore(c.value, true)}</td><td class="num">${c.sharePct.toFixed(1)}%</td><td class="num">${formatPercent(c.yoyGrowthPct)}</td></tr>`).join('')}
    </tbody>
  </table>
  <h2>Key Analytical Findings</h2>
  <ul>
    ${insights.map((ins) => `<li style="margin-bottom:8px;"><strong>${ins.headline}:</strong> ${ins.explanation}</li>`).join('')}
  </ul>
  <h2>Forecast Summary (${forecast.horizon} Months)</h2>
  <p>${forecast.canForecast ? `Projected total: <strong>${formatCrore(forecast.predictedTotal, true)}</strong> (${formatPercent(forecast.expectedGrowthPct)} vs comparable prior year). Holdout RMSE: ${formatCrore(forecast.evaluation.rmse)} vs ${formatCrore(forecast.evaluation.baselineRmse)} for Seasonal Naive baseline.` : 'Forecast unavailable for current selection.'}</p>
  <div class="note"><strong>Disclaimer:</strong> All values in this report are deterministically simulated DEMO DATA and do not represent official Government of India, GSTN, or RBI filings. Statistical anomalies indicate unusual patterns and do not establish fraud or wrongdoing.</div>
</body>
</html>`;
  const filename = `taxscope-brief-${sanitizeFilenameSegment(filters.state)}-${sanitizeFilenameSegment(
    filters.financialYear
  )}.html`;
  triggerDownload(html, filename, 'text/html;charset=utf-8;');
  return filename;
}
