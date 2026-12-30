import { useState } from 'react';
import { Badge, Card, DemoButton, EmptyState, Field, Modal, PageHeader, useDemo } from '~/components/demo';
import { useApp } from './context';
import { planById } from './data';
import type { Send } from './data';
import { formatWhen, isPast } from './engine';
import styles from './voice.module.css';

const statuses = {
  scheduled: { label: 'Scheduled', tone: 'accent' },
  sent: { label: 'Sent (simulated)', tone: 'good' },
  cancelled: { label: 'Cancelled', tone: 'neutral' },
} as const;

export function Sending() {
  const { state, dispatch } = useApp();
  const { go, toast } = useDemo();
  const [moving, setMoving] = useState<Send>();
  const [date, setDate] = useState('');
  const [time, setTime] = useState('10:00');
  const [problem, setProblem] = useState('');
  const name = (id: string) => state.clients.find(client => client.id === id)!.name;
  const waiting = state.sends.filter(send => send.status === 'scheduled');
  const past = state.sends.filter(send => send.status !== 'scheduled');
  const { pending } = state;

  const row = (send: Send) => (
    <li key={send.id} data-send={name(send.clientId)}>
      <div>
        <strong>{name(send.clientId)}</strong>
        <span className={styles.sub}>
          {planById(send.planId)!.name} brochure by {send.channel},{' '}
          {formatWhen(state.today, send.date, send.time)}
        </span>
      </div>
      <span className={styles.end}>
        <Badge tone={statuses[send.status].tone}>{statuses[send.status].label}</Badge>
        {send.status === 'scheduled' && (
          <>
            <DemoButton
              aria-label={`Move the send to ${name(send.clientId)}`}
              onClick={() => {
                setMoving(send);
                setDate(send.date);
                setTime('10:00');
                setProblem('');
              }}
            >
              Move
            </DemoButton>
            <DemoButton
              aria-label={`Send now to ${name(send.clientId)}`}
              onClick={() => {
                dispatch({ type: 'send-now', sendId: send.id });
                toast('Sent. This is simulated; nothing left your browser.');
              }}
            >
              Send now
            </DemoButton>
            <DemoButton
              variant="danger"
              aria-label={`Cancel the send to ${name(send.clientId)}`}
              onClick={() => {
                dispatch({ type: 'cancel-send', sendId: send.id });
                toast('Cancelled. Nothing will go.');
              }}
            >
              Cancel
            </DemoButton>
          </>
        )}
      </span>
    </li>
  );

  const move = () => {
    const [hours, minutes] = time.split(':').map(Number);
    const at = hours! * 60 + minutes!;
    if (!date || Number.isNaN(at)) return setProblem('Choose a date and a time.');
    dispatch({ type: 'move-send', sendId: moving!.id, date, time: at });
    if (isPast(state.today, date, at))
      return setProblem('That time has already passed, so the old time stays.');
    toast('Moved to the new time.');
    setMoving(undefined);
  };

  return (
    <>
      <PageHeader
        title="Sending"
        description="Only your own client, only with consent. Nothing in this demo leaves your browser."
        actions={
          <DemoButton variant="primary" icon="mic" onClick={() => go('assistant')}>
            Send by voice
          </DemoButton>
        }
      />
      {pending && (
        <Card title="Waiting for your yes" icon="alert" description={`${planById(pending.planId)!.name} brochure for ${name(pending.clientId)}`}>
          <DemoButton variant="primary" icon="arrow" onClick={() => go('assistant')}>
            Check the card
          </DemoButton>
        </Card>
      )}
      <Card title="To be sent" icon="clock" data-tour="sending">
        {waiting.length ? (
          <ul className={styles.list}>{waiting.map(row)}</ul>
        ) : (
          <EmptyState title="No timed brochure is waiting." />
        )}
      </Card>
      <Card title="Earlier" icon="send">
        {past.length ? <ul className={styles.list}>{past.map(row)}</ul> : <EmptyState title="Nothing sent yet." />}
      </Card>

      <Modal
        open={!!moving}
        title="Move to another time"
        onClose={() => setMoving(undefined)}
        footer={
          <>
            <DemoButton onClick={() => setMoving(undefined)}>Keep the old time</DemoButton>
            <DemoButton variant="primary" onClick={move}>
              Move send
            </DemoButton>
          </>
        }
      >
        <Field label="Date" hint="Today’s demo clock is 11:00 am.">
          <input type="date" value={date} min={state.today} onChange={event => setDate(event.target.value)} />
        </Field>
        <Field label="Time">
          <input type="time" value={time} onChange={event => setTime(event.target.value)} />
        </Field>
        <p role="alert" className={styles.problem}>
          {problem}
        </p>
      </Modal>
    </>
  );
}
