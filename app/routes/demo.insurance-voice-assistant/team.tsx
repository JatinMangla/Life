import { useState } from 'react';
import { Badge, BarChart, Card, DataTable, Grid, PageHeader, Segmented, Stat } from '~/components/demo';
import { addDays, formatDate } from '~/utils/demo';
import { useApp } from './context';
import { AGENT } from './data';
import styles from './voice.module.css';

interface AgentRow {
  name: string;
  clients: number;
  visits: number;
  open: number;
  late: number;
  due: number;
}

type Measure = 'work' | 'money';

export function Team() {
  const { state } = useApp();
  const [measure, setMeasure] = useState<Measure>('work');
  const mine = state.clients.filter(client => client.owner === 'me');
  const soon = addDays(state.today, 30);
  const rows: AgentRow[] = [
    {
      name: AGENT,
      clients: mine.length,
      // Two visits before today come with the sample data; saving a client adds one.
      visits: 2 + mine.filter(client => client.id.startsWith('c')).length,
      open: state.tasks.filter(task => !task.done).length,
      late: 0,
      due: mine.filter(client => client.policy && client.policy.due <= soon).length,
    },
    { name: 'Neel Menon', clients: 11, visits: 6, open: 7, late: 3, due: 4 },
    { name: 'Farida Khan', clients: 9, visits: 8, open: 4, late: 0, due: 3 },
  ];
  const total = (key: Exclude<keyof AgentRow, 'name'>) => rows.reduce((sum, row) => sum + row[key], 0);

  return (
    <>
      <PageHeader
        title="Team report"
        description={`Manager view for Suresh Pillai, as of ${formatDate(state.today)}. Agents are told their manager sees this.`}
        actions={<Badge tone="accent">Manager view</Badge>}
      />
      <Grid min={200}>
        <Stat icon="users" label="Clients" value={total('clients')} />
        <Stat icon="calendar" label="Visits in the last 7 days" value={total('visits')} />
        <Stat icon="check" label="Open client tasks" value={total('open')} />
        <Stat icon="alert" label="Late client tasks" value={total('late')} />
      </Grid>
      <Card title="By agent" icon="chart" data-tour="team">
        <Segmented<Measure>
          label="Chart"
          value={measure}
          onChange={setMeasure}
          items={[
            { id: 'work', label: 'Work' },
            { id: 'money', label: 'Premiums due' },
          ]}
        />
        <div className={styles.chartBox}>
          <BarChart
            label={measure === 'work' ? 'Visits and open tasks by agent' : 'Premiums due in 30 days by agent'}
            labels={rows.map(row => row.name)}
            series={
              measure === 'work'
                ? [
                    { name: 'Visits, 7 days', values: rows.map(row => row.visits) },
                    { name: 'Open tasks', values: rows.map(row => row.open) },
                  ]
                : [{ name: 'Premiums due in 30 days', values: rows.map(row => row.due) }]
            }
          />
        </div>
        <DataTable
          label="Agents"
          rows={rows}
          rowKey={row => row.name}
          columns={[
            { id: 'name', header: 'Agent', cell: row => <strong>{row.name}</strong> },
            { id: 'clients', header: 'Clients', align: 'end', cell: row => row.clients },
            { id: 'visits', header: 'Visits', align: 'end', cell: row => row.visits },
            { id: 'open', header: 'Open tasks', align: 'end', cell: row => row.open },
            { id: 'late', header: 'Late', align: 'end', cell: row => row.late },
            { id: 'due', header: 'Due in 30 days', align: 'end', cell: row => row.due },
            {
              id: 'standing',
              header: 'Standing',
              cell: row => (
                <Badge tone={row.late ? 'warn' : 'good'} icon={row.late ? 'alert' : 'check'}>
                  {row.late ? 'May need help' : 'On track'}
                </Badge>
              ),
            },
          ]}
        />
      </Card>
    </>
  );
}
