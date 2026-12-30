/** Green, amber and red rules, matching the thresholds of the real status page. */

export type Health = 'green' | 'amber' | 'red';

const SEVERITY: Record<Health, number> = { green: 0, amber: 1, red: 2 };

export const worstState = (states: readonly Health[]): Health =>
  states.reduce<Health>(
    (worst, state) => (SEVERITY[state] > SEVERITY[worst] ? state : worst),
    'green'
  );

export const RULES = {
  media: { amberAt: 0.7, redAt: 0.85 },
  documents: { amberAt: 0.6, redAt: 0.85 },
  backup: { amberAt: 0.7, redAt: 0.9 },
  database: { amberAt: 0.5, redAt: 0.8 },
  ram: { amberAt: 0.8, redAt: 0.92 },
} as const;

export function percentState(
  metric: keyof typeof RULES,
  used: number,
  total: number
): Health {
  // An unmeasured total is unknown, never healthy.
  if (total <= 0) return 'amber';
  const fraction = used / total;
  if (fraction >= RULES[metric].redAt) return 'red';
  return fraction >= RULES[metric].amberAt ? 'amber' : 'green';
}

/** The collector pushes every minute, so five missed pushes is already late. */
export function stalenessState(ageMinutes: number): Health {
  if (ageMinutes > 15) return 'red';
  return ageMinutes > 5 ? 'amber' : 'green';
}

export function backupAgeState(ageHours: number): Health {
  if (ageHours > 48) return 'red';
  return ageHours > 26 ? 'amber' : 'green';
}

export function drillState(ageDays: number): Health {
  if (ageDays > 180) return 'red';
  return ageDays > 90 ? 'amber' : 'green';
}

export function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const value = bytes / 1024 ** i;
  return `${value.toFixed(value >= 100 || i === 0 ? 0 : 1)} ${units[i]}`;
}

/** Days until `limit` at the fitted daily rate of an evenly spaced series. */
export function daysUntilFull(daily: readonly number[], limit: number): number | null {
  const n = daily.length;
  if (n < 2) return null;
  const meanX = (n - 1) / 2;
  const meanY = daily.reduce((sum, value) => sum + value, 0) / n;
  let top = 0;
  let bottom = 0;
  daily.forEach((value, x) => {
    top += (x - meanX) * (value - meanY);
    bottom += (x - meanX) ** 2;
  });
  const perDay = top / bottom;
  const remaining = limit - daily[n - 1]!;
  return perDay > 0 && remaining > 0 ? Math.round(remaining / perDay) : null;
}
