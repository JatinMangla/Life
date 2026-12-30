import { useState } from 'react';
import { Badge, Card, DemoButton, EmptyState, Field, PageHeader, useDemo } from '~/components/demo';
import { formatDate } from '~/utils/demo';
import { useApp } from './context';
import { goalNames, planById } from './data';
import { firstName, formatWhen, rupees, suggestPlan } from './engine';
import styles from './voice.module.css';

export function Clients() {
  const { state, dispatch, openClientId, openClient, ask } = useApp();
  const { go, toast } = useDemo();
  const [query, setQuery] = useState('');
  const [note, setNote] = useState('');
  const mine = state.clients.filter(client => client.owner === 'me');
  const shown = mine.filter(client => client.name.toLowerCase().includes(query.trim().toLowerCase()));
  const client = mine.find(item => item.id === openClientId) ?? mine[0]!;
  const tasks = state.tasks.filter(task => task.clientId === client.id && !task.done);
  const sends = state.sends.filter(send => send.clientId === client.id);
  const match = suggestPlan(client);
  const say = (text: string) => {
    ask(text);
    go('assistant');
  };

  return (
    <>
      <PageHeader
        title="Clients"
        description={`${mine.length} clients are yours. Other agents’ clients are not shown.`}
      />
      <div className={styles.split}>
        <Card title="Your clients" className={styles.picker}>
          <Field label="Search by name">
            <input value={query} onChange={event => setQuery(event.target.value)} />
          </Field>
          {shown.length ? (
            <ul className={styles.list}>
              {shown.map(item => (
                <li key={item.id}>
                  <button
                    type="button"
                    className={styles.pick}
                    aria-pressed={item.id === client.id}
                    onClick={() => openClient(item.id)}
                  >
                    <span className={styles.avatar} aria-hidden="true">
                      {item.name[0]}
                    </span>
                    <span>
                      <strong>{item.name}</strong>
                      <span className={styles.sub}>
                        {item.goal ? goalNames[item.goal] : 'Need not recorded'}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="No client has that name." />
          )}
        </Card>

        <div className={styles.column}>
          <Card
            title={client.name}
            icon="user"
            description={`${client.age ? `Age ${client.age}` : 'Age not recorded'}, ${client.city}`}
            actions={
              <Badge tone={client.consent ? 'good' : 'warn'}>
                {client.consent ? 'Consent recorded' : 'No consent yet'}
              </Badge>
            }
            data-tour="profile"
          >
            <dl className={styles.preview}>
              <dt>Wants</dt>
              <dd>{client.goal ? goalNames[client.goal] : 'Not recorded'}</dd>
              <dt>Email</dt>
              <dd>{client.email} (sample)</dd>
              <dt>Health note</dt>
              <dd>{client.health ?? 'None recorded'}</dd>
              <dt>Policy</dt>
              <dd>
                {client.policy
                  ? `${planById(client.policy.planId)!.name}, ${rupees(client.policy.premium)} due ${formatDate(client.policy.due)}`
                  : 'No policy yet'}
              </dd>
              <dt>Suggested plan</dt>
              <dd>
                {client.suggested ? (
                  planById(client.suggested)!.name
                ) : match ? (
                  <button type="button" className={styles.link} onClick={() => say(`Which plan suits ${firstName(client)}?`)}>
                    Ask the assistant
                  </button>
                ) : (
                  'Needs age and need first'
                )}
              </dd>
            </dl>
            <div className={styles.attachActions}>
              <DemoButton
                variant="primary"
                icon="send"
                onClick={() => say(`Send ${firstName(client)} the brochure`)}
              >
                Prepare brochure
              </DemoButton>
              {!client.consent && (
                <DemoButton
                  icon="check"
                  onClick={() => {
                    dispatch({ type: 'consent', clientId: client.id });
                    toast(`Consent recorded for ${client.name}.`);
                  }}
                >
                  Record consent
                </DemoButton>
              )}
            </div>
          </Card>

          <Card title="Tasks and sending" icon="clock">
            {tasks.length || sends.length ? (
              <ul className={styles.list}>
                {tasks.map(task => (
                  <li key={task.id}>
                    <strong>{task.title}</strong>
                    <span className={styles.sub}>{formatWhen(state.today, task.date, task.time)}</span>
                  </li>
                ))}
                {sends.map(send => (
                  <li key={send.id}>
                    <strong>{planById(send.planId)!.name} brochure</strong>
                    <span className={styles.sub}>
                      {send.status === 'sent' ? 'Sent' : send.status === 'scheduled' ? 'Will go' : 'Cancelled'}{' '}
                      {formatWhen(state.today, send.date, send.time)} by {send.channel}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState title="Nothing open for this client." />
            )}
          </Card>

          <Card title="Notes" icon="file">
            <form
              className={styles.noteForm}
              onSubmit={event => {
                event.preventDefault();
                if (!note.trim()) return;
                dispatch({ type: 'note', clientId: client.id, text: note.trim() });
                setNote('');
                toast('Note saved.');
              }}
            >
              <Field label={`New note about ${firstName(client)}`}>
                <input value={note} onChange={event => setNote(event.target.value)} />
              </Field>
              <DemoButton type="submit" icon="plus" disabled={!note.trim()}>
                Save note
              </DemoButton>
            </form>
            {client.notes.length ? (
              <ul className={styles.list}>
                {client.notes.map((item, index) => (
                  <li key={`${client.id}-${client.notes.length - index}`}>
                    <span>{item.text}</span>
                    <span className={styles.sub}>{formatDate(item.date)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={styles.sub}>No notes yet.</p>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
