import { useState } from 'react';
import { Badge, Card, DataTable, DemoButton, Field, PageHeader, Segmented, useDemo } from '~/components/demo';
import { useApp } from './context';
import { goalNames, planById, plans } from './data';
import type { Goal, Plan } from './data';
import { firstName, rupees } from './engine';
import styles from './voice.module.css';

type Filter = Goal | 'all';

const compareRows: readonly { label: string; value: (plan: Plan) => string }[] = [
  { label: 'For', value: plan => goalNames[plan.goal] },
  { label: 'Entry age', value: plan => `${plan.minAge} to ${plan.maxAge}` },
  { label: 'Sample premium a year', value: plan => rupees(plan.premium) },
  { label: 'Sample cover', value: plan => rupees(plan.cover) },
  { label: 'Term', value: plan => plan.term },
  { label: 'Guaranteed', value: plan => plan.guaranteed },
  { label: 'Not guaranteed', value: plan => plan.notGuaranteed },
];

export function Plans() {
  const { state, ask } = useApp();
  const { go } = useDemo();
  const clients = state.clients.filter(client => client.owner === 'me');
  const suggested = clients.find(client => client.id === state.focus)?.suggested;
  const [filter, setFilter] = useState<Filter>('all');
  const [planId, setPlanId] = useState(suggested ?? plans[0]!.id);
  const [otherId, setOtherId] = useState(planId === 'first' ? 'term' : 'first');
  const [clientId, setClientId] = useState(state.focus ?? clients[0]!.id);
  const plan = planById(planId)!;
  const other = planById(otherId === planId ? (planId === 'term' ? 'first' : 'term') : otherId)!;
  const shown = plans.filter(item => filter === 'all' || item.goal === filter);
  const client = clients.find(item => item.id === clientId) ?? clients[0]!;

  return (
    <>
      <PageHeader
        title="Plans"
        description="Invented sample plans of a fictional insurer, with sample figures. The real prototype reads SBI Life’s public brochures."
      />
      <Segmented<Filter>
        label="Filter plans by need"
        value={filter}
        onChange={setFilter}
        items={[
          { id: 'all', label: 'All', count: plans.length },
          ...(Object.keys(goalNames) as Goal[]).map(id => ({ id, label: goalNames[id] })),
        ]}
      />
      <div className={styles.split}>
        <Card title="Library" className={styles.picker}>
          <ul className={styles.list}>
            {shown.map(item => (
              <li key={item.id}>
                <button
                  type="button"
                  className={styles.pick}
                  aria-pressed={item.id === planId}
                  onClick={() => setPlanId(item.id)}
                >
                  <span>
                    <strong>{item.name}</strong>
                    <span className={styles.sub}>
                      {goalNames[item.goal]}, ages {item.minAge} to {item.maxAge}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Card>

        <div className={styles.column}>
          <Card title={plan.name} icon="shield" actions={<Badge tone="warn">Sample plan</Badge>} data-tour="plan">
            <p>{plan.summary}</p>
            <dl className={styles.figures}>
              <div>
                <dt>Premium a year</dt>
                <dd>{rupees(plan.premium)}</dd>
              </div>
              <div>
                <dt>Cover</dt>
                <dd>{rupees(plan.cover)}</dd>
              </div>
              <div>
                <dt>Term</dt>
                <dd>{plan.term}</dd>
              </div>
            </dl>
            <h3 className={styles.subhead}>Talk guide</h3>
            <ul className={styles.bullets}>
              {plan.talk.map(line => (
                <li key={line}>{line}</li>
              ))}
              <li>Ask: {plan.askFirst}</li>
            </ul>
            <p className={styles.source}>
              Source: {plan.source}. The assistant explains; you recommend.
            </p>
            <div className={styles.sendFor}>
              <Field label="Brochure for">
                <select value={client.id} onChange={event => setClientId(event.target.value)}>
                  {clients.map(item => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </Field>
              <DemoButton
                variant="primary"
                icon="send"
                onClick={() => {
                  ask(`Send ${firstName(client)} the ${plan.name} brochure`);
                  go('assistant');
                }}
              >
                Prepare to send
              </DemoButton>
            </div>
          </Card>

          <Card title="Compare" icon="grid">
            <Field label={`Compare ${plan.name} with`}>
              <select value={other.id} onChange={event => setOtherId(event.target.value)}>
                {plans
                  .filter(item => item.id !== plan.id)
                  .map(item => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
              </select>
            </Field>
            <DataTable
              label="Plan comparison"
              rows={compareRows}
              rowKey={row => row.label}
              columns={[
                { id: 'label', header: 'Point', cell: row => <strong>{row.label}</strong> },
                { id: 'a', header: plan.name, cell: row => row.value(plan) },
                { id: 'b', header: other.name, cell: row => row.value(other) },
              ]}
            />
          </Card>
        </div>
      </div>
    </>
  );
}
