import {
  Badge,
  Card,
  DataTable,
  DemoButton,
  DemoIcon,
  Meter,
  PageHeader,
  Row,
  Stack,
  Stat,
  Grid,
} from '~/components/demo';
import { addDays, formatDate } from '~/utils/demo';
import { BACKUP_LIMIT_MIB, CHECK_STEPS, DRILL_STEPS } from './data';
import type { Snapshot } from './data';
import styles from './personal-vault.module.css';

export type RunKind = 'check' | 'drill';

export interface BackupState {
  snapshots: readonly Snapshot[];
  /** Days since the last restore drill. */
  drillAge: number;
  run?: { kind: RunKind; step: number };
  done?: RunKind;
}

export const stepsFor = (kind: RunKind) => (kind === 'check' ? CHECK_STEPS : DRILL_STEPS);

export const lastVerified = (snapshots: readonly Snapshot[]) =>
  snapshots.find(snapshot => snapshot.checked);

export const Backups = ({
  today,
  backup,
  onRun,
}: {
  today: string;
  backup: BackupState;
  onRun: (kind: RunKind) => void;
}) => {
  const { snapshots, run, done, drillAge } = backup;
  const latest = snapshots[0]!;
  const verified = lastVerified(snapshots);
  const kind = run?.kind ?? done;
  const day = (age: number) => formatDate(addDays(today, -age));
  const percent = latest.sizeMib / BACKUP_LIMIT_MIB;

  return (
    <Stack>
      <PageHeader
        title="Backups"
        description="Nightly restic backups of the photo database and the recent originals that fit. Videos are not included."
      />
      <Grid min={220}>
        <Stat
          icon="shield"
          label="Last verified backup"
          value={verified ? day(verified.age) : 'Never'}
          hint={verified && `Snapshot ${verified.id}`}
        />
        <Stat
          icon="refresh"
          label="Last restore drill"
          value={day(drillAge)}
          hint="Passed, database only"
        />
        <Stat
          icon="database"
          label="Snapshots kept"
          value={snapshots.length}
          hint="One per night in this sample"
        />
      </Grid>
      <Card
        title="Verify and restore"
        description="On the real system these are server scripts on a timer. Here you can walk through them; nothing runs on a server."
        icon="activity"
        data-tour="drill"
      >
        <Row>
          <DemoButton
            variant="primary"
            icon="refresh"
            busy={run?.kind === 'drill'}
            disabled={!!run}
            onClick={() => onRun('drill')}
          >
            Simulate restore drill
          </DemoButton>
          <DemoButton
            icon="check"
            busy={run?.kind === 'check'}
            disabled={!!run}
            onClick={() => onRun('check')}
          >
            Simulate integrity check
          </DemoButton>
        </Row>
        {kind && (
          <ol className={styles.steps} aria-live="polite">
            {stepsFor(kind).map((label, index) => {
              const state =
                !run || index < run.step
                  ? 'done'
                  : index === run.step
                    ? 'now'
                    : 'waiting';

              return (
                <li key={label} data-state={state}>
                  <DemoIcon name={state === 'done' ? 'check' : 'clock'} size={16} />
                  <span>{label}</span>
                  <span className={styles.stepState}>
                    {state === 'done' ? 'Done' : state === 'now' ? 'Running' : 'Waiting'}
                  </span>
                </li>
              );
            })}
          </ol>
        )}
        {done && !run && (
          <p className={styles.sub} data-testid="run-result">
            {done === 'drill'
              ? 'Result: pass, database only. Restoring original photos is still to be proven, so the drill does not claim it.'
              : 'Result: no errors found. The newest snapshot now counts as verified.'}
          </p>
        )}
      </Card>
      <Card title="History" icon="clock">
        <Meter
          label="Backup storage, free tier"
          value={latest.sizeMib}
          max={BACKUP_LIMIT_MIB}
          text={`${(latest.sizeMib / 1024).toFixed(1)} of 10 GB (${Math.round(percent * 100)}%)`}
          tone="good"
        />
        <p className={styles.sub}>
          The backup script refuses to run past 85%, because over-limit objects can be
          deleted by the provider.
        </p>
        <DataTable
          label="Backup history"
          rows={snapshots}
          rowKey={row => row.id}
          columns={[
            { id: 'date', header: 'Night of', cell: row => day(row.age) },
            {
              id: 'id',
              header: 'Snapshot',
              cell: row => <code className={styles.mono}>{row.id}</code>,
            },
            {
              id: 'size',
              header: 'Repository size',
              cell: row => `${row.sizeMib.toLocaleString('en-GB')} MiB`,
              align: 'end',
            },
            {
              id: 'check',
              header: 'Integrity',
              cell: row =>
                row.checked ? (
                  <Badge tone="good" icon="check">
                    Verified
                  </Badge>
                ) : (
                  <Badge tone="warn" icon="clock">
                    Not yet checked
                  </Badge>
                ),
            },
          ]}
        />
      </Card>
    </Stack>
  );
};
