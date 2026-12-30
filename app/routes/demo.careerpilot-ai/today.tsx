import {
  BarChart,
  Card,
  DemoButton,
  Grid,
  Meter,
  PageHeader,
  Stat,
  useDemo,
} from '~/components/demo';
import { useApp } from './context';
import {
  AI_LIMIT,
  SEARCH_LIMIT,
  counts,
  needsAction,
  nextAction,
  resumeScores,
  visibleJobs,
  weekly,
} from './logic';
import { firstName } from './writing';
import styles from './careerpilot.module.css';

export const Today = () => {
  const { state } = useApp();
  const { go } = useDemo();
  const totals = counts(state);
  const next = nextAction(state);
  const weeks = weekly(state);
  const jobs = visibleJobs(state);
  const strong = jobs.filter(job => job.analysed && job.score >= 80).length;

  const todo = [
    { view: 'inbox', count: needsAction(state).length, title: 'Emails waiting on you', detail: needsAction(state)[0]?.subject ?? 'Nothing to answer.' },
    { view: 'applications', count: totals.ready, title: 'Ready for you to submit', detail: 'Prepared in full, not sent.' },
    { view: 'jobs', count: strong, title: 'Strong matches', detail: 'Scored 80 or higher.' },
    { view: 'resume', count: resumeScores(state).overall, title: 'Resume score', detail: 'Out of 100, from the last review.' },
  ];

  const funnel = [
    ['Submitted', totals.submitted],
    ['Replied', totals.replied],
    ['Screening', totals.screen],
    ['Interview', totals.interview],
    ['Offer', totals.offer],
  ] as const;

  return (
    <>
      <PageHeader
        title={`Good to see you, ${firstName(state.profile.name)}`}
        description="What moves your job search forward today."
      />

      <Card data-tour="next" className={styles.next}>
        <div>
          <p className={styles.eyebrow}>Do this next</p>
          <h2 className={styles.nextTitle}>{next.headline}</h2>
          <p className={styles.muted}>{next.detail}</p>
        </div>
        <DemoButton variant="primary" icon="arrow" onClick={() => go(next.view)}>
          {next.cta}
        </DemoButton>
      </Card>

      <div className={styles.todo}>
        {todo.map(item => (
          <button key={item.title} type="button" className={styles.todoItem} onClick={() => go(item.view)}>
            <span className={styles.todoCount}>{item.count}</span>
            <span className={styles.truncate}>
              <span className={styles.strong}>{item.title}</span>
              <span className={styles.muted}>{item.detail}</span>
            </span>
          </button>
        ))}
      </div>

      <Grid min={150}>
        <Stat label="Submitted by you" value={totals.submitted} />
        <Stat label="Replies" value={totals.replied} />
        <Stat label="Reply rate" value={`${totals.replyRate}%`} />
        <Stat label="Waiting to be sent" value={totals.ready + totals.opened} />
      </Grid>

      <div className={styles.split}>
        <Card title="Applications over time" description="Submitted each week, and how many of those got a reply.">
          <BarChart
            label="Applications submitted and replied to, by week"
            labels={weeks.map(week => week.label)}
            series={[
              { name: 'Submitted', values: weeks.map(week => week.sent) },
              { name: 'Replied', values: weeks.map(week => week.replied) },
            ]}
          />
        </Card>
        <Card title="Your funnel" description="Everything you have confirmed as sent.">
          {funnel.map(([label, value]) => (
            <Meter key={label} label={label} value={value} max={totals.submitted || 1} text={String(value)} />
          ))}
        </Card>
      </div>

      <Card title="Free-tier usage" description="The app warns you as a free-tier limit approaches." data-tour="usage">
        <Grid min={220}>
          <Meter
            label="AI calls today"
            value={Math.min(state.aiCalls, AI_LIMIT)}
            max={AI_LIMIT}
            text={`${Math.max(0, AI_LIMIT - state.aiCalls)} of ${AI_LIMIT} left`}
            tone={state.aiCalls >= AI_LIMIT * 0.8 ? 'warn' : 'accent'}
          />
          <Meter
            label="Job search calls this month"
            value={state.searches}
            max={SEARCH_LIMIT}
            text={`${SEARCH_LIMIT - state.searches} of ${SEARCH_LIMIT} left`}
          />
        </Grid>
      </Card>
    </>
  );
};
