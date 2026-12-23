export function formatCrore(value: number, compact = false): string {
  if (!Number.isFinite(value)) return '—';
  const abs = Math.abs(value);
  const sign = value < 0 ? '−' : '';

  if (compact && abs >= 100000) {
    return `${sign}₹${(abs / 100000).toFixed(2)}L Cr`;
  }
  if (compact && abs >= 1000) {
    return `${sign}₹${(abs / 1000).toFixed(abs >= 10000 ? 1 : 2)}k Cr`;
  }
  return `${sign}₹${Math.round(abs).toLocaleString('en-IN')} Cr`;
}

export function formatCroreShort(value: number): string {
  if (!Number.isFinite(value)) return '—';
  const abs = Math.abs(value);
  const sign = value < 0 ? '−' : '';

  if (abs >= 100000) {
    return `${sign}₹${(abs / 100000).toFixed(2)}L`;
  }
  if (abs >= 1000) {
    return `${sign}₹${(abs / 1000).toFixed(1)}k`;
  }
  return `${sign}₹${Math.round(abs)}`;
}

export function formatPercent(value: number | null | undefined, signed = true, decimals = 1): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return 'N/A';
  const sign = signed && value > 0 ? '+' : value < 0 ? '−' : '';
  return `${sign}${Math.abs(value).toFixed(decimals)}%`;
}

export function formatNumber(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return '—';
  return value.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatRangeLabel(monthStart: number, monthEnd: number, fiscalMonths: string[]): string {
  const start = fiscalMonths[Math.max(0, Math.min(11, monthStart))];
  const end = fiscalMonths[Math.max(0, Math.min(11, monthEnd))];
  if (monthStart === 0 && monthEnd === 11) return 'Full year (Apr–Mar)';
  if (monthStart === monthEnd) return start;
  return `${start}–${end}`;
}

export function sanitizeFilenameSegment(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
