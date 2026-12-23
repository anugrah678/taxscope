import type {
  ForecastHorizon,
  ForecastPoint,
  ForecastResult,
  MonthlyGstRecord,
  TaxComponentKey,
} from '../types/tax';
import { FISCAL_MONTHS, GST_DATASET } from '../data/gstDataset';
import { getComponentValue } from './analytics';

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 === 0 ? (s[mid - 1] + s[mid]) / 2 : s[mid];
}

function nextPeriodLabel(lastPeriod: string, offsetMonths: number): { period: string; label: string } {
  const [yr, mo] = lastPeriod.split('-').map(Number);
  const totalMonths = yr * 12 + (mo - 1) + offsetMonths;
  const nextYr = Math.floor(totalMonths / 12);
  const nextMo = (totalMonths % 12) + 1;
  const period = `${nextYr}-${String(nextMo).padStart(2, '0')}`;
  // Convert calendar month (1..12) to fiscal index (Apr=0 ... Mar=11)
  const fiscalIdx = nextMo >= 4 ? nextMo - 4 : nextMo + 8;
  return { period, label: `${FISCAL_MONTHS[fiscalIdx]} ${nextYr}` };
}

interface FittedModel {
  predict: (stepsAhead: number) => number;
  seasonalFactors: number[];
  slope: number;
  level: number;
}

/**
 * Robust Damped Seasonal Exponential Trend model:
 * 1. Computes median-normalized multiplicative seasonal indices (resistant to Apr–Jun 2020 shock).
 * 2. Deseasonalizes the series and fits a recency-weighted damped linear trend
 *    (excluding extreme lockdown troughs via Huber-like downweighting).
 */
function fitSeasonalDampedTrend(values: number[], monthIndices: number[]): FittedModel {
  const n = values.length;

  // Step 1: Rolling centered annual ratio -> median seasonal factor per fiscal month
  const ratiosByMonth: number[][] = Array.from({ length: 12 }, () => []);
  for (let i = 0; i < n; i++) {
    const start = Math.max(0, i - 6);
    const end = Math.min(n - 1, i + 5);
    const localMed = median(values.slice(start, end + 1));
    if (localMed > 0) {
      ratiosByMonth[monthIndices[i]].push(values[i] / localMed);
    }
  }
  const rawFactors = ratiosByMonth.map((arr) => (arr.length > 0 ? median(arr) : 1));
  const factorMean = rawFactors.reduce((a, b) => a + b, 0) / 12;
  const seasonalFactors = rawFactors.map((f) => f / (factorMean || 1));

  // Step 2: Deseasonalized series
  const deseasonalized = values.map((v, i) => v / Math.max(seasonalFactors[monthIndices[i]], 0.2));

  // Step 3: Weighted linear regression with exponential recency decay (alpha emphasis on recent 36 months)
  // and outlier downweighting based on median residual so pandemic lockdown doesn't bias trend slope.
  const weights = deseasonalized.map((_, i) => {
    const recency = Math.exp(-0.045 * (n - 1 - i));
    // Downweight early pandemic months (< 60% of global median)
    const globalMed = median(deseasonalized);
    const shockPenalty = deseasonalized[i] < globalMed * 0.65 ? 0.05 : 1.0;
    return recency * shockPenalty;
  });

  const wSum = weights.reduce((a, b) => a + b, 0);
  const tMean = weights.reduce((s, w, i) => s + w * i, 0) / wSum;
  const yMean = weights.reduce((s, w, i) => s + w * deseasonalized[i], 0) / wSum;

  let cov = 0;
  let varT = 0;
  for (let i = 0; i < n; i++) {
    const dt = i - tMean;
    cov += weights[i] * dt * (deseasonalized[i] - yMean);
    varT += weights[i] * dt * dt;
  }

  const slope = varT > 0 ? cov / varT : 0;
  const lastIdx = n - 1;
  // Blend last 3 deseasonalized observations with regression intercept at n-1 for smooth continuity
  const regLast = yMean + slope * (lastIdx - tMean);
  const recentTail = median(deseasonalized.slice(Math.max(0, n - 4)));
  const level = 0.72 * regLast + 0.28 * recentTail;
  const phi = 0.96; // gentle damping factor

  const lastMonthIdx = monthIndices[lastIdx];

  return {
    seasonalFactors,
    slope,
    level,
    predict(stepsAhead: number) {
      let dampedSum = 0;
      for (let k = 1; k <= stepsAhead; k++) {
        dampedSum += Math.pow(phi, k);
      }
      const targetMonthIdx = (lastMonthIdx + stepsAhead) % 12;
      const trendForecast = Math.max(0, level + slope * dampedSum);
      return trendForecast * seasonalFactors[targetMonthIdx];
    },
  };
}

function errorMetrics(actuals: number[], preds: number[]): {
  mae: number;
  rmse: number;
  mape: number | null;
} {
  const n = actuals.length;
  if (n === 0) return { mae: 0, rmse: 0, mape: null };

  let absErr = 0;
  let sqErr = 0;
  let pctErr = 0;
  let validPctCount = 0;

  for (let i = 0; i < n; i++) {
    const err = actuals[i] - preds[i];
    absErr += Math.abs(err);
    sqErr += err * err;
    if (actuals[i] > 0) {
      pctErr += Math.abs(err / actuals[i]) * 100;
      validPctCount++;
    }
  }

  return {
    mae: absErr / n,
    rmse: Math.sqrt(sqErr / n),
    mape: validPctCount > 0 ? pctErr / validPctCount : null,
  };
}

export function generateForecast(
  state: string,
  taxComponent: TaxComponentKey,
  horizon: ForecastHorizon,
  dataset: MonthlyGstRecord[] = GST_DATASET
): ForecastResult {
  const series = dataset
    .filter((r) => r.state === state)
    .sort((a, b) => a.calendarPeriod.localeCompare(b.calendarPeriod));

  if (series.length < 36) {
    return {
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
      reasonIfUnavailable: 'At least 36 monthly observations are required for seasonal holdout evaluation and forecasting.',
    };
  }

  const values = series.map((r) => getComponentValue(r, taxComponent));
  const monthIndices = series.map((r) => r.monthIndex);

  // 1. Out-of-sample 12-month holdout evaluation
  const holdoutMonths = 12;
  const splitIdx = series.length - holdoutMonths;
  const trainVals = values.slice(0, splitIdx);
  const trainMonths = monthIndices.slice(0, splitIdx);
  const holdoutActuals = values.slice(splitIdx);

  const evalModel = fitSeasonalDampedTrend(trainVals, trainMonths);
  const evalPreds = holdoutActuals.map((_, i) => evalModel.predict(i + 1));
  const baselinePreds = holdoutActuals.map((_, i) => values[splitIdx + i - 12]);

  const modelStats = errorMetrics(holdoutActuals, evalPreds);
  const baselineStats = errorMetrics(holdoutActuals, baselinePreds);

  const improvementOverBaselinePct =
    baselineStats.rmse > 0
      ? ((baselineStats.rmse - modelStats.rmse) / baselineStats.rmse) * 100
      : null;

  // Residual std dev from holdout for honest prediction intervals
  const residuals = holdoutActuals.map((a, i) => a - evalPreds[i]);
  const residualStd = Math.sqrt(
    residuals.reduce((s, r) => s + r * r, 0) / Math.max(residuals.length - 1, 1)
  );

  // 2. Fit final model on full historical series for forward projection
  const fullModel = fitSeasonalDampedTrend(values, monthIndices);

  // Show last 24 historical months for clean chart legibility
  const displayHistoryCount = 24;
  const historyStart = Math.max(0, series.length - displayHistoryCount);
  const points: ForecastPoint[] = [];

  for (let i = historyStart; i < series.length; i++) {
    const r = series[i];
    const isLastActual = i === series.length - 1;
    points.push({
      period: r.calendarPeriod,
      label: r.monthLabel,
      actual: values[i],
      // Anchor predicted line on last actual point so chart connects seamlessly
      predicted: isLastActual ? values[i] : null,
      baseline: i >= splitIdx ? Math.round(baselinePreds[i - splitIdx]) : null,
      lower95: isLastActual ? values[i] : null,
      upper95: isLastActual ? values[i] : null,
      isForecast: false,
    });
  }

  const lastRecord = series[series.length - 1];
  let predictedTotal = 0;

  for (let h = 1; h <= horizon; h++) {
    const { period, label } = nextPeriodLabel(lastRecord.calendarPeriod, h);
    const pred = Math.max(0, Math.round(fullModel.predict(h)));
    // Interval widens progressively with forecast horizon
    const halfWidth = Math.round(1.96 * residualStd * Math.sqrt(1 + 0.09 * (h - 1)));
    const baselineSameMonth = Math.round(values[series.length - 12 + ((h - 1) % 12)]);

    predictedTotal += pred;

    points.push({
      period,
      label,
      actual: null,
      predicted: pred,
      baseline: baselineSameMonth,
      lower95: Math.max(0, pred - halfWidth),
      upper95: pred + halfWidth,
      isForecast: true,
    });
  }

  // Compare forecast sum against the same months in the prior year
  let comparableHistoricalTotal = 0;
  for (let h = 1; h <= horizon; h++) {
    comparableHistoricalTotal += values[series.length - 12 + ((h - 1) % 12)];
  }
  const expectedGrowthPct =
    comparableHistoricalTotal > 0
      ? ((predictedTotal - comparableHistoricalTotal) / comparableHistoricalTotal) * 100
      : null;

  return {
    points,
    horizon,
    predictedTotal,
    comparableHistoricalTotal,
    expectedGrowthPct,
    evaluation: {
      modelName: 'Seasonal Damped Trend',
      baselineName: 'Seasonal Naive (t − 12)',
      holdoutMonths,
      mae: Math.round(modelStats.mae),
      rmse: Math.round(modelStats.rmse),
      mape: modelStats.mape,
      baselineMae: Math.round(baselineStats.mae),
      baselineRmse: Math.round(baselineStats.rmse),
      baselineMape: baselineStats.mape,
      improvementOverBaselinePct,
    },
    canForecast: true,
  };
}
