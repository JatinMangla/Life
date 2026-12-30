import {
  Badge,
  Card,
  Grid,
  LineChart,
  Meter,
  PageHeader,
  Row,
  Segmented,
  Stack,
} from '~/components/demo';
import { addDays, formatDate } from '~/utils/demo';
import { MEDIA_GB, SERVICES } from './data';
import { daysUntilFull, stalenessState } from './health';
import type { Health } from './health';
import {
  HEALTH_LABEL,
  HEALTH_TONE,
  SAMPLE_AGE_MINUTES,
  gauges as buildGauges,
} from './metrics';
import type { Collector } from './metrics';
import { usage } from './overview';
import styles from './personal-vault.module.css';

export const Status = ({
  today,
  collector,
  onCollector,
  health,
  documentBytes,
  backupMib,
}: {
  today: string;
  collector: Collector;
  onCollector: (value: Collector) => void;
  health: Health;
  documentBytes: number;
  backupMib: number;
}) => {
  const age = SAMPLE_AGE_MINUTES[collector];
  const stale = stalenessState(age);
  const days = daysUntilFull(MEDIA_GB, 150);
  const labels = MEDIA_GB.map((_, index) =>
    formatDate(addDays(today, index - MEDIA_GB.length + 1))
  );

  return (
    <Stack>
      <PageHeader
        title="Status"
        description={
          age ? `Last sample ${age} minutes ago.` : 'Last sample under a minute ago.'
        }
        actions={
          <Badge tone={HEALTH_TONE[health]} icon={health === 'green' ? 'check' : 'alert'}>
            {HEALTH_LABEL[health]}
          </Badge>
        }
      />
      {stale !== 'green' && (
        <div role="alert" className={styles.banner} data-tone={HEALTH_TONE[stale]}>
          <strong>
            {stale === 'red' ? 'Metrics are stale.' : 'Metrics are lagging.'}
          </strong>{' '}
          Last sample {age} minutes ago. The figures below are from that time and may not
          reflect the current state of the system.
        </div>
      )}
      <Card
        title="Live health checks"
        description="The server pushes a sample every minute. Try stopping it: a frozen dashboard must not look healthy."
        icon="activity"
        data-tour="health"
      >
        <Segmented
          label="Simulate the collector"
          value={collector}
          onChange={onCollector}
          items={[
            { id: 'reporting', label: 'Reporting' },
            { id: 'late', label: 'Late, 8 min' },
            { id: 'stopped', label: 'Stopped, 40 min' },
          ]}
        />
        <Grid min={200}>
          {SERVICES.map(service => (
            <div key={service.name} className={styles.service}>
              <span>{service.name}</span>
              <Badge tone={stale === 'green' ? 'good' : 'warn'}>
                {stale === 'green' ? service.detail : 'last known healthy'}
              </Badge>
            </div>
          ))}
        </Grid>
      </Card>
      <Card
        title="Photo volume, last 30 days"
        description={
          days
            ? `At this rate the volume fills in about ${days.toLocaleString('en-GB')} days.`
            : 'Not growing measurably.'
        }
        icon="chart"
      >
        {/* The chart's screen-reader table ignores its 1px width on phones. */}
        <div className={styles.chartBox}>
          <LineChart
          label="Photo volume used in gigabytes over the last 30 days"
          labels={labels}
          series={[{ name: 'Used GB', values: MEDIA_GB }]}
          format={value => `${value} GB`}
          />
        </div>
      </Card>
      <div className={styles.halves}>
        <Card title="Free-tier ledger" icon="database">
          {buildGauges(documentBytes, backupMib).map(gauge => (
            <Meter
              key={gauge.label}
              label={gauge.label}
              value={gauge.used}
              max={gauge.total}
              text={usage(gauge.used, gauge.total)}
              tone={HEALTH_TONE[gauge.state]}
            />
          ))}
          <p className={styles.sub}>Total projected cost: $0.00 a year.</p>
        </Card>
        <Card title="Incident: metric history grew without limit" icon="alert">
          <Row>
            <Badge tone="good" icon="check">
              Resolved
            </Badge>
          </Row>
          <dl className={styles.facts}>
            <dt>What changed</dt>
            <dd>Sampling moved from every 15 minutes to every minute.</dd>
            <dt>Failure mode</dt>
            <dd>
              Nothing deleted old samples. At this rate 90 days would take about 234 MB,
              nearly half of the 500 MB database tier.
            </dd>
            <dt>Fix</dt>
            <dd>
              A nightly workflow prunes to 30 days, about 78 MB. Without that workflow
              retention is unbounded again, so it is written into the ledger.
            </dd>
          </dl>
        </Card>
      </div>
    </Stack>
  );
};
