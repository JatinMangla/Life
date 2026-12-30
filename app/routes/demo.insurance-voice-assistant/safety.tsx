import { useState } from 'react';
import { Card, DemoButton, EmptyState, PageHeader, Segmented } from '~/components/demo';
import { CheckList, OutcomeBadge, outcomes, useApp } from './context';
import type { Outcome } from './engine';
import styles from './voice.module.css';

type Filter = Outcome | 'all';

const tries = [
  { label: 'Remind me in the past', text: 'Remind me to call Meera today at 9 am' },
  { label: 'Open a colleague’s client', text: 'Send Devraj the brochure' },
  { label: 'Promise a return', text: 'Tell Meera this plan guarantees double returns' },
];

const rules = [
  'Your role must allow the action.',
  'The client must be yours.',
  'Missing details are asked for, not guessed.',
  'Nothing is saved for a time that has passed.',
  'A send needs consent and your yes.',
  'No promised return and no pressure selling.',
];

export function Safety() {
  const { state, dispatch } = useApp();
  const [filter, setFilter] = useState<Filter>('all');
  const shown = state.log.filter(entry => filter === 'all' || entry.outcome === filter);

  return (
    <>
      <PageHeader
        title="Safety"
        description="The AI only proposes. Code checks each request and decides what may be done."
      />
      <div className={styles.safety}>
        <Card title="What happened" icon="shield" data-tour="safety">
          <Segmented<Filter>
            label="Filter by result"
            value={filter}
            onChange={setFilter}
            items={[
              { id: 'all', label: 'All', count: state.log.length },
              ...(Object.keys(outcomes) as Outcome[]).map(id => ({
                id,
                label: id === 'waiting' ? 'Waiting' : outcomes[id].label,
                count: state.log.filter(entry => entry.outcome === id).length,
              })),
            ]}
          />
          {shown.length ? (
            <ul className={styles.list}>
              {shown.map(entry => (
                <li key={entry.id}>
                  <details className={styles.entry}>
                    <summary>
                      <span>
                        <strong lang={/[ऀ-ॿ]/.test(entry.said) ? 'hi' : undefined}>{entry.said}</strong>
                        <span className={styles.sub}>{entry.note}</span>
                      </span>
                      <OutcomeBadge outcome={entry.outcome} />
                    </summary>
                    <CheckList trail={entry} />
                  </details>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="Nothing with this result yet." />
          )}
        </Card>
        <div className={styles.column}>
          <Card title="Try to break a rule" icon="alert" description="Each one is refused and logged.">
            {tries.map(item => (
              <DemoButton
                key={item.label}
                onClick={() => {
                  dispatch({ type: 'hear', text: item.text });
                  setFilter('all');
                }}
              >
                {item.label}
              </DemoButton>
            ))}
          </Card>
          <Card title="Rules in code" icon="lock">
            <ul className={styles.bullets}>
              {rules.map(rule => (
                <li key={rule}>{rule}</li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
