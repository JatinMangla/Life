import { useEffect, useState } from 'react';
import {
  Badge,
  Card,
  DataTable,
  DemoButton,
  EmptyState,
  PageHeader,
  Segmented,
  useDemo,
} from '~/components/demo';
import { duration } from './engine';
import type { AuditEntry, World } from './engine';
import { outcomeTone, timeOfDay } from './shared';
import styles from './analytics.module.css';

type Filter = 'all' | 'screens' | 'writes' | 'refused';

const matches: Record<Filter, (entry: AuditEntry) => boolean> = {
  all: () => true,
  screens: entry => entry.tool.startsWith('shots_'),
  writes: entry => entry.tool === 'claims_submit',
  refused: entry => entry.outcome === 'refused',
};

export const Audit = ({ world }: { world: World }) => {
  const { go } = useDemo();
  const [filter, setFilter] = useState<Filter>('all');
  const rows = [...world.audit].reverse().filter(matches[filter]);
  const count = (id: Filter) => world.audit.filter(matches[id]).length;

  return (
    <>
      <PageHeader
        title="Audit log"
        description="Every call you made in this session, newest first, including each screenshot accessed."
      />

      <Segmented
        label="Filter the log"
        value={filter}
        onChange={setFilter}
        items={[
          { id: 'all', label: 'All', count: count('all') },
          { id: 'screens', label: 'Screenshots', count: count('screens') },
          { id: 'writes', label: 'Claim writes', count: count('writes') },
          { id: 'refused', label: 'Refused', count: count('refused') },
        ]}
      />

      <Card data-tour="audit" aria-label="Log entries">
        {world.audit.length ? (
          <DataTable
            label="Audit entries"
            rows={rows}
            rowKey={entry => String(entry.seq)}
            empty="No entries of this kind yet."
            columns={[
              { id: 'at', header: 'Time', cell: entry => timeOfDay(entry.at) },
              { id: 'caller', header: 'Caller', cell: entry => entry.caller },
              { id: 'tool', header: 'Tool', cell: entry => <code>{entry.tool}</code> },
              {
                id: 'outcome',
                header: 'Outcome',
                cell: entry => <Badge tone={outcomeTone[entry.outcome]}>{entry.outcome}</Badge>,
              },
              {
                id: 'detail',
                header: 'Detail',
                cell: entry => (
                  <div className={styles.detail}>
                    {entry.detail}
                    {!!entry.paths.length && (
                      <details>
                        <summary>
                          {entry.paths.length} screenshot path
                          {entry.paths.length === 1 ? '' : 's'}
                        </summary>
                        <ul>
                          {entry.paths.map(path => (
                            <li key={path}>
                              <code>{path}</code>
                            </li>
                          ))}
                        </ul>
                      </details>
                    )}
                  </div>
                ),
              },
            ]}
          />
        ) : (
          <EmptyState title="Nothing logged yet. Ask a question and it appears here." icon="shield">
            <DemoButton variant="primary" onClick={() => go('chat')}>
              Go to chat
            </DemoButton>
          </EmptyState>
        )}
      </Card>
    </>
  );
};

const remaining = (ms: number) => {
  const seconds = Math.ceil(ms / 1000);

  if (seconds >= 86400) {
    return `${Math.floor(seconds / 86400)}d ${Math.floor((seconds % 86400) / 3600)}h`;
  }
  if (seconds >= 3600) return duration(seconds / 60);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
};

const layout = [
  ['client:<id>', 'Registered OAuth client', 'No expiry'],
  ['pending:<txn>', 'In-flight authorisation request', '10 minutes'],
  ['code:<code>', 'Authorisation code', '10 minutes, deleted on use'],
  ['token:<token>', 'Access token and its identity', 'Token lifetime (1 hour here)'],
  ['refresh:<token>', 'Pointer to its access token', 'Token lifetime + 30 days'],
  ['roster:<org>:<user>', 'Cached member list', '90 seconds'],
] as const;

export const State = ({ world }: { world: World }) => {
  const { go } = useDemo();
  const [now, setNow] = useState<number>();

  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);

    return () => clearInterval(timer);
  }, [world.keys]);

  const rows = Object.entries(world.keys)
    .filter(([, value]) => value.expiresAt === null || (!!now && value.expiresAt > now))
    .map(([key, value]) => ({ key, ...value }));

  return (
    <>
      <PageHeader
        title="Stored state"
        description="What the server keeps in Redis between requests. Lifetimes count down as you watch."
        actions={
          <DemoButton icon="key" onClick={() => go('connect')}>
            Run a sign-in
          </DemoButton>
        }
      />

      <Card title="Live keys" icon="database" data-tour="keys">
        <DataTable
          label="Live Redis keys"
          rows={now ? rows : []}
          rowKey={row => row.key}
          empty="Reading the store…"
          columns={[
            {
              id: 'key',
              header: 'Key',
              cell: row => <code className={styles.key}>{row.key}</code>,
            },
            { id: 'holds', header: 'Holds', cell: row => row.holds },
            {
              id: 'ttl',
              header: 'Expires in',
              align: 'end',
              cell: row => (row.expiresAt === null ? 'Never' : remaining(row.expiresAt - now!)),
            },
          ]}
        />
      </Card>

      <Card title="Key layout" icon="file">
        <DataTable
          label="Redis key layout"
          rows={layout}
          rowKey={row => row[0]}
          columns={[
            { id: 'key', header: 'Key', cell: row => <code>{row[0]}</code> },
            { id: 'holds', header: 'Holds', cell: row => row[1] },
            { id: 'ttl', header: 'Lifetime', cell: row => row[2] },
          ]}
        />
      </Card>
    </>
  );
};
