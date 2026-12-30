import { Badge, Card, DemoButton, EmptyState, Grid, PageHeader, Stat, useDemo } from '~/components/demo';
import { addDays, formatDate } from '~/utils/demo';
import { useApp } from './context';
import { NOW_MINUTES, planById } from './data';
import type { Task } from './data';
import { formatTime, rupees } from './engine';
import styles from './voice.module.css';

export function Day() {
  const { state, dispatch, openClient } = useApp();
  const { go, toast } = useDemo();
  const byTime = (a: Task, b: Task) => a.date.localeCompare(b.date) || a.time - b.time;
  const today = state.tasks.filter(task => task.date === state.today).sort(byTime);
  const later = state.tasks.filter(task => task.date > state.today).sort(byTime);
  const due = state.clients
    .filter(client => client.owner === 'me' && client.policy && client.policy.due <= addDays(state.today, 45))
    .sort((a, b) => a.policy!.due.localeCompare(b.policy!.due));

  const rows = (tasks: Task[]) => (
    <ul className={styles.list}>
      {tasks.map(task => (
        <li key={task.id}>
          <label className={styles.task} data-done={task.done}>
            <input
              type="checkbox"
              checked={task.done}
              onChange={() => {
                dispatch({ type: 'toggle-task', taskId: task.id });
                toast(task.done ? 'Task reopened.' : 'Task marked done.');
              }}
            />
            <span>
              {task.title}
              <span className={styles.sub}>
                {task.date === state.today ? '' : `${formatDate(task.date)}, `}
                {formatTime(task.time)}
              </span>
            </span>
          </label>
          <Badge tone={task.kind === 'meeting' ? 'accent' : 'neutral'}>
            {task.kind === 'meeting' ? 'Meeting' : task.kind === 'call' ? 'Call' : 'Task'}
          </Badge>
        </li>
      ))}
    </ul>
  );

  return (
    <>
      <PageHeader
        title="My day"
        description={`${formatDate(state.today, { weekday: 'long', day: 'numeric', month: 'long' })}. Demo clock ${formatTime(NOW_MINUTES)}.`}
        actions={
          <DemoButton variant="primary" icon="mic" onClick={() => go('assistant')}>
            Add by voice
          </DemoButton>
        }
      />
      <Grid min={200}>
        <Stat icon="check" label="Open today" value={today.filter(task => !task.done).length} />
        <Stat icon="calendar" label="Coming later" value={later.filter(task => !task.done).length} />
        <Stat icon="clock" label="Premiums in 45 days" value={due.length} />
        <Stat
          icon="send"
          label="Brochures waiting to go"
          value={state.sends.filter(send => send.status === 'scheduled').length}
        />
      </Grid>
      <Grid min={340} className={styles.top}>
        <Card title="Today" icon="calendar" data-tour="tasks">
          {today.length ? rows(today) : <EmptyState title="Nothing planned for today." />}
          {!!later.length && (
            <>
              <h3 className={styles.subhead}>Coming up</h3>
              {rows(later)}
            </>
          )}
        </Card>
        <Card title="Premiums due" icon="clock" description="Your clients only, next 45 days">
          <ul className={styles.list}>
            {due.map(client => (
              <li key={client.id}>
                <div>
                  <strong>{client.name}</strong>
                  <span className={styles.sub}>
                    {planById(client.policy!.planId)!.name}, due {formatDate(client.policy!.due)}
                  </span>
                </div>
                <span className={styles.end}>
                  {rupees(client.policy!.premium)}
                  <DemoButton
                    variant="ghost"
                    icon="arrow"
                    aria-label={`Open ${client.name}`}
                    onClick={() => {
                      openClient(client.id);
                      go('clients');
                    }}
                  />
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </Grid>
    </>
  );
}
