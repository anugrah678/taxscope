import type {
  AnomalyMethod,
  AnomalySeverity,
  DetectedAnomaly,
  FilterState,
  IndividualTaxComponent,
  MonthlyGstRecord,
  TaxComponentKey,
} from '../types/tax';
import { ALL_INDIA, GST_DATASET } from '../data/gstDataset';
import { getComponentValue } from './analytics';

function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

function stdDev(values: number[], avg?: number): number {
  if (values.length < 2) return 0;
  const m = avg ?? mean(values);
  const variance = values.reduce((sum, v) => sum + (v - m) ** 2, 0) / (values.length - 1);
  return Math.sqrt(variance);
}

function quartiles(values: number[]): { q1: number; median: number; q3: number; iqr: number } {
  const sorted = [...values].sort((a, b) => a - b);
  const pick = (p: number) => {
    const pos = (sorted.length - 1) * p;
    const base = Math.floor(pos);
    const rest = pos - base;
    if (sorted[base + 1] !== undefined) {
      return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
    }
    return sorted[base] ?? 0;
  };
  const q1 = pick(0.25);
  const med = pick(0.5);
  const q3 = pick(0.75);
  return { q1, median: med, q3, iqr: Math.max(q3 - q1, 0.0001) };
}

/**
 * Deterministic Isolation Forest implementation (Liu, Ting & Zhou 2008)
 * over normalized 2D features [seasonalDeviationPct, momChangePct].
 */
function harmonicNumber(n: number): number {
  if (n <= 1) return 0;
  return Math.log(n - 1) + 0.5772156649;
}

function averagePathLengthC(n: number): number {
  if (n <= 1) return 0;
  if (n === 2) return 1;
  return 2 * harmonicNumber(n) - (2 * (n - 1)) / n;
}

interface IsoNode {
  splitFeature?: 0 | 1;
  splitValue?: number;
  left?: IsoNode;
  right?: IsoNode;
  size?: number;
}

function seededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildIsoTree(
  points: [number, number][],
  depth: number,
  maxDepth: number,
  rng: () => number
): IsoNode {
  if (points.length <= 1 || depth >= maxDepth) {
    return { size: points.length };
  }
  const feature: 0 | 1 = rng() < 0.5 ? 0 : 1;
  let minVal = Infinity;
  let maxVal = -Infinity;
  for (const p of points) {
    if (p[feature] < minVal) minVal = p[feature];
    if (p[feature] > maxVal) maxVal = p[feature];
  }
  if (maxVal - minVal < 1e-6) {
    return { size: points.length };
  }
  const splitValue = minVal + rng() * (maxVal - minVal);
  const leftPts: [number, number][] = [];
  const rightPts: [number, number][] = [];
  for (const p of points) {
    if (p[feature] < splitValue) leftPts.push(p);
    else rightPts.push(p);
  }
  if (leftPts.length === 0 || rightPts.length === 0) {
    return { size: points.length };
  }
  return {
    splitFeature: feature,
    splitValue,
    left: buildIsoTree(leftPts, depth + 1, maxDepth, rng),
    right: buildIsoTree(rightPts, depth + 1, maxDepth, rng),
  };
}

function pathLength(point: [number, number], node: IsoNode, depth: number): number {
  if (node.size !== undefined || node.splitFeature === undefined || node.splitValue === undefined) {
    return depth + averagePathLengthC(node.size ?? 1);
  }
  if (point[node.splitFeature] < node.splitValue) {
    return pathLength(point, node.left!, depth + 1);
  }
  return pathLength(point, node.right!, depth + 1);
}

function computeIsolationScores(points: [number, number][]): number[] {
  const n = points.length;
  if (n < 6) return points.map(() => 0);

  const numTrees = 64;
  const sampleSize = Math.min(n, 48);
  const maxDepth = Math.ceil(Math.log2(sampleSize));
  const cNorm = averagePathLengthC(sampleSize);
  const rng = seededRng(90210);

  const forest: IsoNode[] = [];
  for (let t = 0; t < numTrees; t++) {
    const sample: [number, number][] = [];
    for (let i = 0; i < sampleSize; i++) {
      sample.push(points[Math.floor(rng() * n)]);
    }
    forest.push(buildIsoTree(sample, 0, maxDepth, rng));
  }

  return points.map((pt) => {
    const avgDepth = forest.reduce((s, tree) => s + pathLength(pt, tree, 0), 0) / numTrees;
    return Math.pow(2, -avgDepth / Math.max(cNorm, 1e-6));
  });
}

function computeExpectedSeriesForState(
  records: MonthlyGstRecord[],
  component: TaxComponentKey
): number[] {
  // Compute robust median monthly level per FY (so single-month spikes don't pollute baseline)
  const fyMedians = new Map<string, number>();
  const byFy = new Map<string, number[]>();
  for (const r of records) {
    const list = byFy.get(r.financialYear) ?? [];
    list.push(getComponentValue(r, component));
    byFy.set(r.financialYear, list);
  }
  for (const [fy, vals] of byFy.entries()) {
    fyMedians.set(fy, median(vals));
  }

  // Compute robust median seasonal ratio per fiscal month (0..11) across all years
  const seasonalRatios: number[] = [];
  for (let m = 0; m < 12; m++) {
    const ratios: number[] = [];
    for (const r of records) {
      if (r.monthIndex === m) {
        const fyMed = fyMedians.get(r.financialYear) ?? 1;
        if (fyMed > 0) ratios.push(getComponentValue(r, component) / fyMed);
      }
    }
    seasonalRatios.push(median(ratios));
  }

  // Expected value = FY median * month seasonal ratio
  return records.map((r) => {
    const fyMed = fyMedians.get(r.financialYear) ?? getComponentValue(r, component);
    return Math.max(1, Math.round(fyMed * seasonalRatios[r.monthIndex]));
  });
}

function classifySeverity(absDevPct: number, absZ: number, isoScore: number, methodsCount: number): AnomalySeverity {
  if (absDevPct >= 20.5 || (absDevPct >= 18.0 && isoScore >= 0.68 && methodsCount >= 3)) return 'High';
  if (absDevPct >= 16.5 || absZ >= 4.2 || methodsCount >= 3) return 'Medium';
  return 'Low';
}

function analyzeSingleState(
  stateName: string,
  records: MonthlyGstRecord[],
  filters: FilterState
): DetectedAnomaly[] {
  const sorted = [...records].sort((a, b) => a.calendarPeriod.localeCompare(b.calendarPeriod));
  if (sorted.length < 12) return [];

  const targetComponent: TaxComponentKey = filters.taxComponent;
  const expectedValues = computeExpectedSeriesForState(sorted, targetComponent);
  const actualValues = sorted.map((r) => getComponentValue(r, targetComponent));

  // Percentage deviations from seasonal-adjusted expectation
  const pctDeviations = sorted.map((_, i) =>
    expectedValues[i] > 0 ? ((actualValues[i] - expectedValues[i]) / expectedValues[i]) * 100 : 0
  );

  // Month-on-month % change feature for Isolation Forest
  const momChanges = sorted.map((_, i) =>
    i > 0 && actualValues[i - 1] > 0 ? ((actualValues[i] - actualValues[i - 1]) / actualValues[i - 1]) * 100 : 0
  );

  // Robust baseline statistics using trimmed / median-centered deviation
  const devMedian = median(pctDeviations);
  const qStats = quartiles(pctDeviations);
  // Use robust MAD-scaled sigma so extreme lockdown troughs don't mask real anomalies
  const mad = median(pctDeviations.map((d) => Math.abs(d - devMedian)));
  const robustSigma = Math.max(1.4826 * mad, stdDev(pctDeviations) * 0.45, 2.2);
  const devMean = mean(pctDeviations);
  const rawStd = stdDev(pctDeviations, devMean);

  const isoScores = computeIsolationScores(
    pctDeviations.map((d, i) => [d, momChanges[i]])
  );

  // Composition shares per component for shift detection
  const compKeys: IndividualTaxComponent[] = ['CGST', 'SGST', 'IGST', 'CESS'];
  const compShareStats = new Map<IndividualTaxComponent, { mean: number; std: number }>();
  for (const ck of compKeys) {
    const shares = sorted.map((r) => (r.total > 0 ? (getComponentValue(r, ck) / r.total) * 100 : 0));
    const m = mean(shares);
    const s = Math.max(stdDev(shares, m), 0.5);
    compShareStats.set(ck, { mean: m, std: s });
  }

  const anomalies: DetectedAnomaly[] = [];

  for (let i = 0; i < sorted.length; i++) {
    const r = sorted[i];
    if (r.financialYear !== filters.financialYear) continue;
    if (r.monthIndex < filters.monthStart || r.monthIndex > filters.monthEnd) continue;

    const actual = actualValues[i];
    const expected = expectedValues[i];
    const devPct = pctDeviations[i];
    const zScore = (devPct - devMedian) / robustSigma;
    const absZ = Math.abs(zScore);
    const lowerFence = qStats.q1 - 1.5 * qStats.iqr;
    const upperFence = qStats.q3 + 1.5 * qStats.iqr;
    const iqrOutside = devPct < lowerFence || devPct > upperFence;
    const iqrDistance =
      devPct > upperFence
        ? (devPct - upperFence) / qStats.iqr
        : devPct < lowerFence
        ? (lowerFence - devPct) / qStats.iqr
        : 0;
    const isoScore = isoScores[i];

    const methods: AnomalyMethod[] = [];
    if (absZ >= 2.0 && Math.abs(devPct) >= 8.5) methods.push('Z-Score');
    if (iqrOutside && Math.abs(devPct) >= 8.5) methods.push('IQR');
    if (isoScore >= 0.62 && Math.abs(devPct) >= 9.0) methods.push('Isolation Forest');

    // Check tax composition shifts on total view
    let strongestShift: {
      component: IndividualTaxComponent;
      share: number;
      expectedShare: number;
      z: number;
    } | null = null;

    if (targetComponent === 'ALL') {
      for (const ck of compKeys) {
        const share = r.total > 0 ? (getComponentValue(r, ck) / r.total) * 100 : 0;
        const st = compShareStats.get(ck)!;
        const cz = (share - st.mean) / st.std;
        if (Math.abs(cz) >= 2.4 && Math.abs(share - st.mean) >= 2.0) {
          if (!strongestShift || Math.abs(cz) > Math.abs(strongestShift.z)) {
            strongestShift = { component: ck, share, expectedShare: st.mean, z: cz };
          }
        }
      }
      if (strongestShift) {
        methods.push('Composition Shift');
      }
    }

    if (methods.length === 0) continue;

    // Require either a substantial level deviation OR a clear composition shift
    if (methods.length === 1 && methods[0] === 'Isolation Forest' && Math.abs(devPct) < 12) {
      continue;
    }

    const isLevelEvent = methods.some((m) => m !== 'Composition Shift');
    const direction: DetectedAnomaly['direction'] = isLevelEvent
      ? devPct >= 0
        ? 'Spike'
        : 'Drop'
      : 'Shift';

    const displayComponent: IndividualTaxComponent | 'TOTAL' =
      targetComponent !== 'ALL'
        ? targetComponent
        : strongestShift
        ? strongestShift.component
        : 'TOTAL';

    const histStart = Math.max(0, i - 11);
    const histEnd = Math.min(sorted.length - 1, i + 2);
    const historicalSeries = sorted.slice(histStart, histEnd + 1).map((hr, offset) => {
      const idx = histStart + offset;
      return {
        period: hr.calendarPeriod,
        label: hr.monthLabel,
        actual: actualValues[idx],
        expected: expectedValues[idx],
        isTarget: idx === i,
      };
    });

    const reason = buildReason(direction, devPct, zScore, iqrOutside, isoScore, strongestShift, stateName, r.monthLabel);

    const severity = classifySeverity(Math.abs(devPct), absZ, isoScore, methods.length);

    anomalies.push({
      id: `${r.id}-${displayComponent}`,
      state: stateName,
      financialYear: r.financialYear,
      monthIndex: r.monthIndex,
      monthLabel: r.monthLabel,
      calendarPeriod: r.calendarPeriod,
      component: displayComponent,
      actualValue: actual,
      expectedValue: expected,
      deviationAmount: actual - expected,
      deviationPct: devPct,
      zScore,
      iqrDistance,
      isolationScore: isoScore,
      severity,
      direction,
      methodsTriggered: methods,
      reason,
      historicalSeries,
      statsContext: {
        mean: devMean,
        stdDev: rawStd,
        median: qStats.median,
        q1: qStats.q1,
        q3: qStats.q3,
        iqr: qStats.iqr,
        sampleSize: sorted.length,
        shareOfTotalPct: strongestShift?.share,
        expectedSharePct: strongestShift?.expectedShare,
      },
    });
  }

  return anomalies;
}

function buildReason(
  direction: DetectedAnomaly['direction'],
  devPct: number,
  zScore: number,
  iqrOutside: boolean,
  isoScore: number,
  shift: { component: IndividualTaxComponent; share: number; expectedShare: number; z: number } | null,
  stateName: string,
  monthLabel: string
): string {
  const parts: string[] = [];
  if (direction === 'Spike') {
    parts.push(
      `${stateName} recorded collections ${Math.abs(devPct).toFixed(1)}% above the seasonally adjusted baseline in ${monthLabel}`
    );
  } else if (direction === 'Drop') {
    parts.push(
      `${stateName} recorded collections ${Math.abs(devPct).toFixed(1)}% below the seasonally adjusted baseline in ${monthLabel}`
    );
  } else if (shift) {
    const dir = shift.share > shift.expectedShare ? 'above' : 'below';
    parts.push(
      `${shift.component} accounted for ${shift.share.toFixed(1)}% of total GST, ${Math.abs(
        shift.share - shift.expectedShare
      ).toFixed(1)} pp ${dir} its historical average (${shift.expectedShare.toFixed(1)}%)`
    );
  }

  const evidence: string[] = [];
  if (Math.abs(zScore) >= 2.0) evidence.push(`robust Z-score of ${zScore >= 0 ? '+' : ''}${zScore.toFixed(2)}`);
  if (iqrOutside) evidence.push('outside the 1.5× IQR fence');
  if (isoScore >= 0.62) evidence.push(`Isolation Forest score ${isoScore.toFixed(2)}`);
  if (shift && direction !== 'Shift') {
    evidence.push(`${shift.component} share shifted to ${shift.share.toFixed(1)}% vs ${shift.expectedShare.toFixed(1)}% norm`);
  }

  return evidence.length > 0 ? `${parts[0]} (${evidence.join('; ')}).` : `${parts[0]}.`;
}

export function detectAnomalies(
  filters: FilterState,
  dataset: MonthlyGstRecord[] = GST_DATASET
): DetectedAnomaly[] {
  // When All India is selected, evaluate both the national aggregate and individual states
  // so genuine sub-national divergences surface instead of cancelling out in the aggregate.
  const targetStates =
    filters.state === ALL_INDIA
      ? Array.from(new Set(dataset.map((r) => r.state))).filter((s) => s !== 'Other States & UTs')
      : [filters.state];

  const byState = new Map<string, MonthlyGstRecord[]>();
  for (const r of dataset) {
    if (!targetStates.includes(r.state)) continue;
    const arr = byState.get(r.state) ?? [];
    arr.push(r);
    byState.set(r.state, arr);
  }

  const all: DetectedAnomaly[] = [];
  for (const [st, rows] of byState.entries()) {
    all.push(...analyzeSingleState(st, rows, filters));
  }

  const sevRank: Record<AnomalySeverity, number> = { High: 3, Medium: 2, Low: 1 };
  return all.sort((a, b) => {
    if (sevRank[b.severity] !== sevRank[a.severity]) return sevRank[b.severity] - sevRank[a.severity];
    if (b.isolationScore !== a.isolationScore) return b.isolationScore - a.isolationScore;
    return Math.abs(b.deviationPct) - Math.abs(a.deviationPct);
  });
}
