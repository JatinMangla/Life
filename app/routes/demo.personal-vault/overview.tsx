import {
  Badge,
  Card,
  DemoButton,
  Grid,
  Meter,
  PageHeader,
  Row,
  Stack,
  Stat,
  useDemo,
} from '~/components/demo';
import { addDays, formatDate } from '~/utils/demo';
import { lastVerified } from './backups';
import type { BackupState } from './backups';
import { formatBytes, stalenessState } from './health';
import type { Health } from './health';
import {
  HEALTH_LABEL,
  HEALTH_TONE,
  SAMPLE_AGE_MINUTES,
  gauges as buildGauges,
} from './metrics';
import type { Collector } from './metrics';
import type { VaultApi } from './use-vault';
import styles from './personal-vault.module.css';

export const usage = (used: number, total: number) => {
  const percent = (used / total) * 100;
  return `${formatBytes(used)} of ${formatBytes(total)} (${
    percent < 1 ? 'under 1' : Math.round(percent)
  }%)`;
};

export const Overview = ({
  today,
  vault,
  backup,
  collector,
  health,
}: {
  today: string;
  vault: VaultApi;
  backup: BackupState;
  collector: Collector;
  health: Health;
}) => {
  const { go } = useDemo();
  const verified = lastVerified(backup.snapshots);
  const day = (age: number) => formatDate(addDays(today, -age));
  const gauges = buildGauges(vault.storedBytes, backup.snapshots[0]!.sizeMib);
  const stale = stalenessState(SAMPLE_AGE_MINUTES[collector]);

  const checks: [string, Health, string][] = [
    [
      'Collector',
      stale,
      collector === 'reporting'
        ? 'Reporting every minute'
        : `Last sample ${SAMPLE_AGE_MINUTES[collector]} minutes ago`,
    ],
    ['Nightly backup', 'green', `Latest snapshot ${day(backup.snapshots[0]!.age)}`],
    ['Restore drill', 'green', `Database restore passed ${day(backup.drillAge)}`],
    [
      'Free-tier limits',
      gauges.every(gauge => gauge.state === 'green') ? 'green' : 'amber',
      'Cost so far: $0.00 a year',
    ],
  ];

  return (
    <Stack>
      <PageHeader
        title="Overview"
        description="Your documents, photos and backups, and how close each is to its free limit."
        actions={
          <DemoButton variant="primary" icon="folder" onClick={() => go('documents')}>
            Open documents
          </DemoButton>
        }
      />
      <Grid min={220}>
        <Stat icon="file" label="Documents" value={vault.count} hint="Encrypted" />
        <Stat
          icon="shield"
          label="Last verified backup"
          value={verified ? day(verified.age) : 'Never'}
        />
        <Stat
          icon="activity"
          label="System health"
          value={HEALTH_LABEL[health]}
          hint={health === 'green' ? 'All checks pass' : 'See the Status screen'}
        />
      </Grid>
      <Card
        title="Storage against free limits"
        description="Everything runs on free tiers, and some delete data on overage."
        icon="database"
        data-tour="storage"
      >
        <div className={styles.gauges}>
          {gauges.map(gauge => (
            <div key={gauge.label}>
              <Meter
                label={gauge.label}
                value={gauge.used}
                max={gauge.total}
                text={usage(gauge.used, gauge.total)}
                tone={HEALTH_TONE[gauge.state]}
              />
              <p className={styles.sub}>{gauge.note}</p>
            </div>
          ))}
        </div>
      </Card>
      <div className={styles.halves}>
        <Card
          title="Recent documents"
          icon="clock"
          actions={
            vault.docs && (
              <DemoButton variant="ghost" onClick={() => go('documents')}>
                See all
              </DemoButton>
            )
          }
        >
          {vault.docs ? (
            <ul className={styles.list}>
              {vault.docs.slice(0, 4).map(doc => (
                <li key={doc.row.id} className={styles.item}>
                  <div className={styles.itemText}>
                    <p className={styles.itemName}>{doc.filename}</p>
                    <p className={styles.sub}>
                      {formatBytes(doc.plaintextSize)}, added{' '}
                      {formatDate(doc.row.createdAt)}
                    </p>
                  </div>
                </li>
              ))}
              {!vault.docs.length && <li className={styles.sub}>No documents yet.</li>}
            </ul>
          ) : (
            <Stack>
              <p className={styles.sub}>
                File names are encrypted like the files, so they cannot be listed while the
                vault is locked.
              </p>
              <Row>
                <DemoButton icon="unlock" onClick={() => go('documents')}>
                  Unlock to see names
                </DemoButton>
              </Row>
            </Stack>
          )}
        </Card>
        <Card title="Health summary" icon="heart">
          <ul className={styles.list}>
            {checks.map(([label, state, detail]) => (
              <li key={label} className={styles.item}>
                <div className={styles.itemText}>
                  <p className={styles.itemName}>{label}</p>
                  <p className={styles.sub}>{detail}</p>
                </div>
                <Badge tone={HEALTH_TONE[state]}>{HEALTH_LABEL[state]}</Badge>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </Stack>
  );
};
