import { Badge, DemoButton, DemoIcon, useDemo } from '~/components/demo';
import { formatDate } from '~/utils/demo';
import { useApp } from './context';
import { AGENT, goalNames, planById } from './data';
import { firstName, formatWhen, rupees } from './engine';
import type { Message } from './engine';
import styles from './voice.module.css';

/** The card under an assistant reply, read from live data so it never goes stale. */
export function Attached({ message, latest }: { message: Message; latest: boolean }) {
  const { state, dispatch, openClient } = useApp();
  const { go } = useDemo();
  const { attachment } = message;
  if (!attachment) return null;
  const find = (id: string) => state.clients.find(client => client.id === id);
  const show = (id: string) => {
    openClient(id);
    go('clients');
  };

  if (attachment.kind === 'client') {
    const client = find(attachment.clientId);
    if (!client) return null;
    return (
      <div className={styles.attach}>
        <p className={styles.attachTitle}>
          <DemoIcon name="user" size={16} /> {client.name}
          <Badge tone="good">Saved</Badge>
        </p>
        <p>
          {client.age ? `Age ${client.age}` : 'Age not recorded'}
          {client.goal ? `, ${goalNames[client.goal].toLowerCase()}` : ''}
        </p>
        <DemoButton icon="arrow" onClick={() => show(client.id)}>
          Open profile
        </DemoButton>
      </div>
    );
  }

  if (attachment.kind === 'task') {
    const task = state.tasks.find(item => item.id === attachment.taskId);
    if (!task) return null;
    return (
      <div className={styles.attach}>
        <p className={styles.attachTitle}>
          <DemoIcon name="clock" size={16} /> {task.title}
        </p>
        <p>{formatWhen(state.today, task.date, task.time)}</p>
        <DemoButton icon="arrow" onClick={() => go('day')}>
          Open My day
        </DemoButton>
      </div>
    );
  }

  if (attachment.kind === 'plan') {
    const plan = planById(attachment.planId)!;
    return (
      <div className={styles.attach}>
        <p className={styles.attachTitle}>
          <DemoIcon name="shield" size={16} /> {plan.name}
          <Badge tone="warn">Sample plan</Badge>
        </p>
        <ul className={styles.bullets}>
          {attachment.reasons.map(reason => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
        <p className={styles.source}>Source: {plan.source}</p>
        <DemoButton icon="arrow" onClick={() => go('plans')}>
          Compare plans
        </DemoButton>
      </div>
    );
  }

  if (attachment.kind === 'due') {
    return (
      <div className={styles.attach}>
        <ul className={styles.lines}>
          {attachment.clientIds.map(id => {
            const client = find(id);
            if (!client?.policy) return null;
            return (
              <li key={id}>
                <span>{client.name}</span>
                <span>{rupees(client.policy.premium)}</span>
                <span>{formatDate(client.policy.due)}</span>
              </li>
            );
          })}
        </ul>
      </div>
    );
  }

  // Only the newest send card can still be answered.
  const { pending } = state;
  const open = !!pending && (latest || message.id === lastSendCard(state.chat));
  if (!open) {
    return (
      <div className={styles.attach}>
        <p>This card is closed. See Sending for what went out.</p>
        <DemoButton icon="arrow" onClick={() => go('sending')}>
          Open Sending
        </DemoButton>
      </div>
    );
  }
  const client = find(pending.clientId)!;
  const plan = planById(pending.planId)!;

  return (
    <div className={styles.attach} data-kind="send">
      <p className={styles.attachTitle}>
        <DemoIcon name="mail" size={16} /> Preview before sending
        <Badge tone="warn">Not sent</Badge>
      </p>
      <dl className={styles.preview}>
        <dt>To</dt>
        <dd>
          {client.name}, {client.email}
        </dd>
        <dt>By</dt>
        <dd>{pending.channel}</dd>
        <dt>When</dt>
        <dd>
          {pending.when ? formatWhen(state.today, pending.when.date, pending.when.time) : 'Now'}
        </dd>
        <dt>File</dt>
        <dd>{plan.name} sample brochure (PDF)</dd>
        <dt>Text</dt>
        <dd>
          Dear {firstName(client)}, here is the brochure we spoke about. Please read it and ask me
          anything. {AGENT}
        </dd>
      </dl>
      <label className={styles.toggle}>
        <input
          type="checkbox"
          checked={client.consent}
          disabled={client.consent}
          onChange={() => dispatch({ type: 'consent', clientId: client.id })}
        />
        <span>
          {firstName(client)} agreed to receive it by {pending.channel}
        </span>
      </label>
      <div className={styles.attachActions}>
        <DemoButton
          variant="primary"
          icon="send"
          disabled={!client.consent}
          onClick={() => dispatch({ type: 'confirm' })}
        >
          Yes, send it
        </DemoButton>
        <DemoButton onClick={() => dispatch({ type: 'discard' })}>Do not send</DemoButton>
      </div>
    </div>
  );
}

const lastSendCard = (chat: readonly Message[]) =>
  [...chat].reverse().find(item => item.attachment?.kind === 'send')?.id;
