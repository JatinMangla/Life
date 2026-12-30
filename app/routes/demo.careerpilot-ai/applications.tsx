import { useState } from 'react';
import {
  Badge,
  Card,
  DemoButton,
  Grid,
  Modal,
  PageHeader,
  Row,
  Stat,
  useDemo,
} from '~/components/demo';
import { formatDate } from '~/utils/demo';
import { ScoreBadge, useApp } from './context';
import { OUTCOMES, counts } from './logic';
import type { Application, Outcome } from './logic';
import styles from './careerpilot.module.css';

const columns: { title: string; holds: (app: Application) => boolean }[] = [
  { title: 'Ready: you submit', holds: app => app.stage === 'ready' },
  { title: 'Opened: did you submit?', holds: app => app.stage === 'opened' },
  { title: 'Submitted', holds: app => app.outcome === 'applied' },
  { title: 'Replied or screening', holds: app => app.outcome === 'replied' || app.outcome === 'screen' },
  { title: 'Interview or offer', holds: app => app.outcome === 'interview' || app.outcome === 'offer' },
  { title: 'Closed', holds: app => app.outcome === 'rejected' || app.outcome === 'ghosted' },
];

export const Applications = () => {
  const { state, dispatch } = useApp();
  const { go, toast } = useDemo();
  const [viewing, setViewing] = useState<string>();
  const totals = counts(state);
  const app = state.applications.find(entry => entry.id === viewing);

  const submit = (entry: Application) => {
    dispatch({ type: 'stage', id: entry.id, stage: 'submitted' });
    setViewing(undefined);
    toast(`${entry.company} recorded as submitted.`);
  };

  const notYet = (entry: Application) => {
    dispatch({ type: 'stage', id: entry.id, stage: 'ready' });
    setViewing(undefined);
    toast(`${entry.company} is back in the ready column.`);
  };

  const openForm = (entry: Application) => {
    if (entry.stage === 'ready') dispatch({ type: 'stage', id: entry.id, stage: 'opened' });
    setViewing(entry.id);
  };

  return (
    <>
      <PageHeader
        title="Applications"
        description="The AI prepares each one. You press Submit. Nothing is ever sent for you."
        actions={
          <DemoButton variant="primary" icon="plus" onClick={() => go('jobs')}>
            Find a job
          </DemoButton>
        }
      />

      <Grid min={150}>
        <Stat label="Waiting on your approval" value={totals.needsYou} />
        <Stat label="Ready for you to submit" value={totals.ready} />
        <Stat label="Opened, not confirmed" value={totals.opened} />
        <Stat label="You submitted" value={totals.submitted} />
      </Grid>

      <Card title="Status board" description="Move a sent application on as you hear back." data-tour="board">
        {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- scrollable region */}
        <div className={styles.board} role="region" aria-label="Applications by stage" tabIndex={0}>
          {columns.map(column => {
            const items = state.applications.filter(column.holds);

            return (
              <div key={column.title} className={styles.column} data-column={column.title}>
                <h3 className={styles.subhead}>
                  {column.title} <Badge>{items.length}</Badge>
                </h3>
                {!items.length && <p className={styles.muted}>Nothing here.</p>}
                <ul>
                  {items.map(entry => (
                    <li key={entry.id} className={styles.ticket}>
                      <p className={styles.strong}>{entry.company}</p>
                      <p className={styles.muted}>{entry.title}</p>
                      <Row>
                        <ScoreBadge score={entry.score} />
                        <span className={styles.muted}>
                          {entry.submittedOn
                            ? `Sent ${formatDate(entry.submittedOn)}`
                            : `Prepared ${formatDate(entry.preparedOn)}`}
                        </span>
                      </Row>
                      {entry.stage === 'ready' && (
                        <DemoButton
                          variant="primary"
                          icon="external"
                          aria-label={`Open form for ${entry.company}`}
                          onClick={() => openForm(entry)}
                        >
                          Open form
                        </DemoButton>
                      )}
                      {entry.stage === 'opened' && (
                        <Row>
                          <DemoButton
                            variant="primary"
                            aria-label={`I submitted it, ${entry.company}`}
                            onClick={() => submit(entry)}
                          >
                            I submitted it
                          </DemoButton>
                          <DemoButton aria-label={`Not yet for ${entry.company}`} onClick={() => notYet(entry)}>
                            Not yet
                          </DemoButton>
                        </Row>
                      )}
                      {entry.stage === 'submitted' && (
                        <select
                          className={styles.select}
                          aria-label={`Stage for ${entry.company}`}
                          value={entry.outcome}
                          onChange={event => {
                            const outcome = event.target.value as Outcome;
                            dispatch({ type: 'outcome', id: entry.id, outcome });
                            toast(`${entry.company} moved to ${OUTCOMES[outcome].toLowerCase()}.`);
                          }}
                        >
                          {Object.entries(OUTCOMES).map(([value, label]) => (
                            <option key={value} value={value}>
                              {label}
                            </option>
                          ))}
                        </select>
                      )}
                      <DemoButton variant="ghost" aria-label={`View materials for ${entry.company}`} onClick={() => setViewing(entry.id)}>
                        View materials
                      </DemoButton>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </Card>

      <Modal
        open={!!app}
        title={app ? `${app.title} at ${app.company}` : ''}
        onClose={() => setViewing(undefined)}
        footer={
          app && (
            <>
              {app.stage !== 'submitted' && (
                <DemoButton
                  variant="danger"
                  onClick={() => {
                    dispatch({ type: 'withdraw', id: app.id });
                    setViewing(undefined);
                    toast(`${app.company} application deleted. Nothing had been sent.`);
                  }}
                >
                  Delete
                </DemoButton>
              )}
              {app.stage === 'opened' ? (
                <>
                  <DemoButton onClick={() => notYet(app)}>Not yet</DemoButton>
                  <DemoButton variant="primary" onClick={() => submit(app)}>
                    I submitted it
                  </DemoButton>
                </>
              ) : (
                <DemoButton onClick={() => setViewing(undefined)}>Done</DemoButton>
              )}
            </>
          )
        }
      >
        {app && (
          <>
            {app.stage === 'opened' && (
              <p className={styles.warning}>
                In the real app the employer’s own form opens in a new tab and you press Submit
                there. This sample stops here, so tell the app what you would have done.
              </p>
            )}
            <h3 className={styles.subhead}>Resume lines</h3>
            <p className={styles.document}>{app.highlights || 'No changes approved; your resume is sent as it is.'}</p>
            <h3 className={styles.subhead}>Cover letter</h3>
            <p className={styles.document}>{app.letter}</p>
            <h3 className={styles.subhead}>Screening answers</h3>
            <dl className={styles.facts}>
              {app.answers.map(item => (
                <div key={item.question}>
                  <dt>{item.question}</dt>
                  <dd>{item.answer}</dd>
                </div>
              ))}
            </dl>
          </>
        )}
      </Modal>
    </>
  );
};
