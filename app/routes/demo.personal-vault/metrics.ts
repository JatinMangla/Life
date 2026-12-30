import { BACKUP_LIMIT_MIB, GB, MB, MEDIA_GB } from './data';
import { backupAgeState, drillState, percentState, stalenessState } from './health';
import type { Health } from './health';
import { worstState } from './health';

export type Collector = 'reporting' | 'late' | 'stopped';

export const SAMPLE_AGE_MINUTES: Record<Collector, number> = {
  reporting: 0,
  late: 8,
  stopped: 40,
};

export const HEALTH_LABEL: Record<Health, string> = {
  green: 'Healthy',
  amber: 'Attention',
  red: 'Critical',
};

export const HEALTH_TONE = { green: 'good', amber: 'warn', red: 'bad' } as const;

export interface Gauge {
  label: string;
  used: number;
  total: number;
  state: Health;
  note: string;
}

export function gauges(documentBytes: number, backupMib: number): Gauge[] {
  const make = (
    metric: Parameters<typeof percentState>[0],
    label: string,
    used: number,
    total: number,
    note: string
  ) => ({ label, used, total, note, state: percentState(metric, used, total) });

  return [
    make(
      'documents',
      'Document storage',
      documentBytes,
      GB,
      'Uploads are refused at 90%'
    ),
    make(
      'media',
      'Photo volume',
      MEDIA_GB[MEDIA_GB.length - 1]! * GB,
      150 * GB,
      'Never resized: that would be billed'
    ),
    make(
      'backup',
      'Backup storage',
      backupMib * MB,
      BACKUP_LIMIT_MIB * MB,
      'Backup stops at 85%'
    ),
    make('database', 'Database', 92 * MB, 500 * MB, 'Metrics kept for 30 days'),
  ];
}

export function overallHealth({
  gaugeStates,
  collector,
  backupAgeDays,
  drillAge,
}: {
  gaugeStates: readonly Health[];
  collector: Collector;
  backupAgeDays: number;
  drillAge: number;
}): Health {
  return worstState([
    ...gaugeStates,
    stalenessState(SAMPLE_AGE_MINUTES[collector]),
    backupAgeState(backupAgeDays * 24),
    drillState(drillAge),
  ]);
}
