import { useState } from 'react';
import {
  Badge,
  Card,
  DemoButton,
  EmptyState,
  Field,
  PageHeader,
  Row,
  Segmented,
  useDemo,
} from '~/components/demo';
import { addDays, formatDate } from '~/utils/demo';
import { ScoreBadge, SimulatedNote, useApp } from './context';
import { freshJobs } from './data';
import { visibleJobs } from './logic';
import styles from './careerpilot.module.css';

type Scope = 'all' | 'saved';
type Sort = 'match' | 'newest';

export const Jobs = () => {
  const { state, dispatch, busy, runAi } = useApp();
  const { go, toast } = useDemo();
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState('Any');
  const [minimum, setMinimum] = useState(0);
  const [sort, setSort] = useState<Sort>('match');
  const [scope, setScope] = useState<Scope>('all');
  const [hideApplied, setHideApplied] = useState(false);

  const all = visibleJobs(state);
  const applied = new Set(state.applications.map(app => app.jobId));
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const list = all
    .filter(job => scope === 'all' || state.saved.includes(job.id))
    .filter(job => mode === 'Any' || job.mode === mode)
    .filter(job => job.score >= minimum)
    .filter(job => !hideApplied || !applied.has(job.id))
    .filter(job => {
      const text = `${job.title} ${job.company} ${job.location} ${job.skills.join(' ')}`.toLowerCase();
      return words.every(word => text.includes(word));
    })
    .sort((a, b) =>
      sort === 'newest'
        ? a.postedDaysAgo - b.postedDaysAgo
        : Number(b.analysed) - Number(a.analysed) || b.score - a.score
    );

  const open = list.find(job => job.id === state.openJobId);
  const shown = open ?? list[0];
  const rough = state.jobs.filter(job => !job.analysed).length;

  const checkBoards = () =>
    runAi(
      'boards',
      () => {
        const added = freshJobs.filter(job => !state.jobs.some(entry => entry.id === job.id)).length;
        dispatch({ type: 'checkBoards' });
        toast(added ? `${added} new jobs added from company boards.` : 'No new listings since the last check.');
      },
      false
    );

  return (
    <>
      <PageHeader
        title="Job matches"
        description={`${all.length} openings from company boards, scored against your profile.`}
        actions={
          <>
            {!!rough && (
              <DemoButton
                icon="sparkles"
                busy={busy.has('analyse')}
                onClick={() =>
                  runAi('analyse', () => {
                    dispatch({ type: 'analyse' });
                    toast(`${rough} jobs analysed.`);
                  })
                }
              >
                Analyse {rough} more
              </DemoButton>
            )}
            <DemoButton variant="primary" icon="refresh" busy={busy.has('boards')} onClick={checkBoards}>
              Check company boards
            </DemoButton>
          </>
        }
      />

      <Card aria-label="Filters">
        <div className={styles.filters}>
          <Field label="Search title, company or skill">
            <input type="search" value={query} onChange={event => setQuery(event.target.value)} />
          </Field>
          <Field label="Working pattern">
            <select value={mode} onChange={event => setMode(event.target.value)}>
              {['Any', 'Remote', 'Hybrid', 'On site'].map(option => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </Field>
          <Field label="Minimum score">
            <select value={minimum} onChange={event => setMinimum(Number(event.target.value))}>
              <option value={0}>Any score</option>
              <option value={60}>60 or higher</option>
              <option value={75}>75 or higher</option>
              <option value={85}>85 or higher</option>
            </select>
          </Field>
          <Field label="Sort by">
            <select value={sort} onChange={event => setSort(event.target.value as Sort)}>
              <option value="match">Best match</option>
              <option value="newest">Newest</option>
            </select>
          </Field>
        </div>
        <Row>
          <Segmented<Scope>
            label="Which jobs"
            value={scope}
            onChange={setScope}
            items={[
              { id: 'all', label: 'All', count: all.length },
              { id: 'saved', label: 'Saved', count: all.filter(job => state.saved.includes(job.id)).length },
            ]}
          />
          <label className={styles.check}>
            <input type="checkbox" checked={hideApplied} onChange={event => setHideApplied(event.target.checked)} />
            Hide jobs I have prepared
          </label>
          {!!state.removed.length && (
            <DemoButton variant="ghost" onClick={() => dispatch({ type: 'restore' })}>
              Restore {state.removed.length} removed
            </DemoButton>
          )}
        </Row>
      </Card>

      <div className={styles.jobs} data-open={!!open}>
        <Card className={styles.jobList} data-tour="matches" aria-label="Matching jobs">
          {list.length ? (
            <ul className={styles.list}>
              {list.map(job => (
                <li key={job.id}>
                  <button
                    type="button"
                    className={styles.listItem}
                    aria-current={job.id === shown?.id || undefined}
                    onClick={() => dispatch({ type: 'openJob', jobId: job.id })}
                  >
                    <span className={styles.strong}>{job.title}</span>
                    <span className={styles.muted}>
                      {job.company} · {job.location}
                    </span>
                    <span className={styles.badges}>
                      <ScoreBadge score={job.score} rough={!job.analysed} />
                      {state.saved.includes(job.id) && <Badge icon="star">Saved</Badge>}
                      {applied.has(job.id) && <Badge tone="accent">Prepared</Badge>}
                      {job.postedDaysAgo === 0 && <Badge tone="accent">New</Badge>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="No jobs match these filters." icon="search">
              <DemoButton
                onClick={() => {
                  setQuery('');
                  setMode('Any');
                  setMinimum(0);
                  setScope('all');
                  setHideApplied(false);
                }}
              >
                Clear filters
              </DemoButton>
            </EmptyState>
          )}
        </Card>

        {shown && (
          <Card className={styles.jobDetail} data-tour="job-detail" aria-label="Job detail">
            <DemoButton
              variant="ghost"
              icon="back"
              className={styles.backButton}
              onClick={() => dispatch({ type: 'openJob', jobId: '' })}
            >
              Back to list
            </DemoButton>
            <div>
              <h2 className={styles.detailTitle}>{shown.title}</h2>
              <p className={styles.muted}>
                {shown.company} · {shown.location} · {shown.mode}
              </p>
            </div>
            <Row>
              <ScoreBadge score={shown.score} rough={!shown.analysed} />
              <Badge>{shown.salary}</Badge>
              <Badge>{shown.source} board</Badge>
              <Badge icon="calendar">Posted {formatDate(addDays(state.today, -shown.postedDaysAgo))}</Badge>
            </Row>
            <p>{shown.summary}</p>
            <Row>
              {applied.has(shown.id) ? (
                <DemoButton variant="primary" onClick={() => go('applications')}>
                  View application
                </DemoButton>
              ) : (
                <DemoButton
                  variant="primary"
                  icon="sparkles"
                  onClick={() => {
                    dispatch({ type: 'tailorJob', jobId: shown.id });
                    go('tailor');
                  }}
                >
                  Tailor my resume
                </DemoButton>
              )}
              <DemoButton
                icon="star"
                aria-pressed={state.saved.includes(shown.id)}
                onClick={() => {
                  toast(state.saved.includes(shown.id) ? 'Removed from saved jobs.' : 'Job saved.');
                  dispatch({ type: 'save', jobId: shown.id });
                }}
              >
                {state.saved.includes(shown.id) ? 'Saved' : 'Save'}
              </DemoButton>
              <DemoButton
                variant="danger"
                icon="trash"
                onClick={() => {
                  dispatch({ type: 'remove', jobId: shown.id });
                  toast(`${shown.company} removed from your matches.`);
                }}
              >
                Remove
              </DemoButton>
            </Row>
            <div className={styles.prosCons}>
              <div>
                <h3 className={styles.subhead}>In favour</h3>
                <ul className={styles.points} data-kind="pro">
                  {shown.pros.map(point => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className={styles.subhead}>Against</h3>
                <ul className={styles.points} data-kind="con">
                  {shown.cons.map(point => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </div>
            </div>
            <dl className={styles.facts}>
              <dt>Job security</dt>
              <dd>{shown.security}</dd>
              <dt>Career outlook</dt>
              <dd>{shown.outlook}</dd>
              <dt>Asks for</dt>
              <dd>{shown.skills.join(', ')}</dd>
            </dl>
            <SimulatedNote />
          </Card>
        )}
      </div>
    </>
  );
};
