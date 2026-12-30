import { Card, DemoButton, EmptyState, Field, PageHeader, Row, useDemo } from '~/components/demo';
import { ScoreBadge, SimulatedNote, useApp } from './context';
import { visibleJobs } from './logic';
import { buildMaterials, buildPlan } from './writing';
import type { Materials } from './writing';
import styles from './careerpilot.module.css';

export const Tailor = () => {
  const { state, dispatch, busy, runAi } = useApp();
  const { go, toast } = useDemo();
  const jobs = visibleJobs(state);
  const job = jobs.find(entry => entry.id === state.tailorJobId) ?? jobs[0];

  if (!job) return <EmptyState title="No jobs to tailor for. Restore removed jobs first." />;

  const draft = state.drafts[job.id];
  const prepared = state.applications.some(app => app.jobId === job.id);
  const approvedCount = draft ? draft.plan.changes.filter(change => draft.accepted[change.id]).length : 0;

  const propose = () => {
    const plan = buildPlan(job, state.profile);
    runAi(`plan-${job.id}`, () => dispatch({ type: 'plan', jobId: job.id, plan }));
  };

  const write = () => {
    if (!draft) return;
    const materials = buildMaterials(job, state.profile, draft.plan, draft.accepted, draft.answer);
    runAi(`write-${job.id}`, () => dispatch({ type: 'draft', jobId: job.id, patch: { materials } }));
  };

  const edit = (materials: Materials) => dispatch({ type: 'draft', jobId: job.id, patch: { materials } });

  const setAll = (value: boolean) =>
    draft &&
    dispatch({
      type: 'draft',
      jobId: job.id,
      patch: {
        accepted: Object.fromEntries(draft.plan.changes.map(change => [change.id, value])),
        materials: undefined,
      },
    });

  return (
    <>
      <PageHeader
        title="Tailor to a job"
        description="The AI proposes changes and asks for your approval before using any of them."
      />

      <Card data-tour="tailor" title="Choose a job" actions={<ScoreBadge score={job.score} rough={!job.analysed} />}>
        <Field label="Job to tailor for">
          <select value={job.id} onChange={event => dispatch({ type: 'tailorJob', jobId: event.target.value })}>
            {jobs.map(entry => (
              <option key={entry.id} value={entry.id}>
                {entry.title} at {entry.company}
              </option>
            ))}
          </select>
        </Field>
        <p className={styles.muted}>{job.summary}</p>
        <Row>
          {prepared ? (
            <>
              <p>This application is already prepared.</p>
              <DemoButton variant="primary" onClick={() => go('applications')}>
                View application
              </DemoButton>
            </>
          ) : (
            <>
              <DemoButton
                variant={draft ? 'secondary' : 'primary'}
                icon="sparkles"
                busy={busy.has(`plan-${job.id}`)}
                onClick={propose}
              >
                {draft ? 'Propose again' : 'Propose tailoring plan'}
              </DemoButton>
              {draft && (
                <DemoButton
                  variant="ghost"
                  onClick={() => {
                    dispatch({ type: 'discard', jobId: job.id });
                    toast('Draft discarded.');
                  }}
                >
                  Discard draft
                </DemoButton>
              )}
            </>
          )}
        </Row>
      </Card>

      {!draft && !prepared && (
        <Card>
          <EmptyState title="No plan yet. Propose one to see each change before it is used." icon="file" />
        </Card>
      )}

      {draft && (
        <>
          <Card title="Fit and strategy">
            <p>{draft.plan.summary}</p>
            <Field label={draft.plan.question}>
              <input
                value={draft.answer}
                onChange={event =>
                  dispatch({ type: 'draft', jobId: job.id, patch: { answer: event.target.value, materials: undefined } })
                }
              />
            </Field>
            <SimulatedNote />
          </Card>

          <Card
            title={`Proposed changes: ${approvedCount} of ${draft.plan.changes.length} approved`}
            actions={
              <Row>
                <DemoButton variant="ghost" onClick={() => setAll(true)}>
                  Approve all
                </DemoButton>
                <DemoButton variant="ghost" onClick={() => setAll(false)}>
                  Reject all
                </DemoButton>
              </Row>
            }
          >
            <ul className={styles.changes}>
              {draft.plan.changes.map(change => {
                const on = !!draft.accepted[change.id];

                return (
                  <li key={change.id} className={styles.change} data-off={!on}>
                    <div className={styles.changeHead}>
                      <h3 className={styles.subhead}>
                        {change.section}: {on ? 'approved' : 'rejected'}
                      </h3>
                      <DemoButton
                        icon={on ? 'x' : 'check'}
                        aria-label={`${on ? 'Reject' : 'Approve'} ${change.section} change`}
                        onClick={() =>
                          dispatch({
                            type: 'draft',
                            jobId: job.id,
                            patch: { accepted: { ...draft.accepted, [change.id]: !on }, materials: undefined },
                          })
                        }
                      >
                        {on ? 'Reject' : 'Approve'}
                      </DemoButton>
                    </div>
                    <p className={styles.before}>{change.current}</p>
                    <p>{change.proposed}</p>
                    <p className={styles.muted}>Why: {change.reason}</p>
                  </li>
                );
              })}
            </ul>
            <Row>
              <DemoButton
                variant={draft.materials ? 'secondary' : 'primary'}
                icon="sparkles"
                busy={busy.has(`write-${job.id}`)}
                onClick={write}
              >
                Write cover letter and answers
              </DemoButton>
              {!draft.materials && (
                <p className={styles.muted}>Changing an approval means writing these again.</p>
              )}
            </Row>
          </Card>

          {draft.materials && (
            <Card title="Your application, ready to edit" description="Change anything before you keep it.">
              <Field label="Tailored resume lines">
                <textarea
                  rows={6}
                  value={draft.materials.highlights}
                  onChange={event => edit({ ...draft.materials!, highlights: event.target.value })}
                />
              </Field>
              <Field label="Cover letter">
                <textarea
                  rows={12}
                  value={draft.materials.letter}
                  onChange={event => edit({ ...draft.materials!, letter: event.target.value })}
                />
              </Field>
              <h3 className={styles.subhead}>Screening answers</h3>
              {draft.materials.answers.map((item, index) => (
                <Field key={item.question} label={item.question}>
                  <textarea
                    rows={2}
                    value={item.answer}
                    onChange={event =>
                      edit({
                        ...draft.materials!,
                        answers: draft.materials!.answers.map((entry, position) =>
                          position === index ? { ...entry, answer: event.target.value } : entry
                        ),
                      })
                    }
                  />
                </Field>
              ))}
              <Row>
                <DemoButton
                  variant="primary"
                  icon="check"
                  onClick={() => {
                    dispatch({ type: 'approve', jobId: job.id });
                    toast(`${job.company} is ready for you to submit.`);
                    go('applications');
                  }}
                >
                  Approve and add to applications
                </DemoButton>
              </Row>
            </Card>
          )}
        </>
      )}
    </>
  );
};
