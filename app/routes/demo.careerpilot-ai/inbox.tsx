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
import { SimulatedNote, useApp } from './context';
import type { MailCategory } from './data';
import { OUTCOMES, needsAction } from './logic';
import { draftReply } from './writing';
import styles from './careerpilot.module.css';

const labels: Record<MailCategory, string> = {
  applied_reply: 'Application reply',
  recruiter_outreach: 'Recruiter',
  job_alert: 'Job alert',
  bulk_requirement: 'Bulk requirement',
};

type Tab = MailCategory | 'action' | 'all';

export const Inbox = () => {
  const { state, dispatch, busy, runAi } = useApp();
  const { go, toast } = useDemo();
  const [tab, setTab] = useState<Tab>('action');
  const [openId, setOpenId] = useState('');
  const action = needsAction(state);
  const inTab = (id: Tab) =>
    id === 'all' ? state.mail : id === 'action' ? action : state.mail.filter(mail => mail.category === id);
  const list = inTab(tab);
  const mail = list.find(entry => entry.id === openId) ?? list[0];
  const app = mail?.company
    ? state.applications.find(entry => entry.company === mail.company && entry.stage === 'submitted')
    : undefined;
  const reply = mail ? state.replies[mail.id] : undefined;
  const handled = !!mail && state.handled.includes(mail.id);

  return (
    <>
      <PageHeader
        title="Job inbox"
        description="Job mail sorted from the rest. 14 other emails are hidden."
        actions={
          <DemoButton
            variant="primary"
            icon="refresh"
            busy={busy.has('sync')}
            onClick={() =>
              runAi('sync', () => {
                const before = state.mail.length;
                const hasNew = state.applications.some(
                  entry =>
                    entry.outcome === 'applied' && !state.mail.some(item => item.company === entry.company)
                );
                dispatch({ type: 'syncMail' });
                setTab('all');
                setOpenId('');
                toast(hasNew && before ? '1 new email synced and sorted.' : 'No new job mail.');
              })
            }
          >
            Sync inbox
          </DemoButton>
        }
      />

      <Segmented<Tab>
        label="Mail category"
        value={tab}
        onChange={id => {
          setTab(id);
          setOpenId('');
        }}
        items={[
          { id: 'action', label: 'Needs action', count: action.length },
          { id: 'applied_reply', label: 'Application replies', count: inTab('applied_reply').length },
          { id: 'recruiter_outreach', label: 'Recruiter mail', count: inTab('recruiter_outreach').length },
          { id: 'job_alert', label: 'Job alerts', count: inTab('job_alert').length },
          { id: 'bulk_requirement', label: 'Bulk', count: inTab('bulk_requirement').length },
          { id: 'all', label: 'All', count: state.mail.length },
        ]}
      />

      {!mail ? (
        <Card data-tour="mail">
          <EmptyState title="Nothing here right now." />
        </Card>
      ) : (
        <div className={styles.mail}>
          <Card data-tour="mail" aria-label="Emails">
            <ul className={styles.list}>
              {list.map(entry => (
                <li key={entry.id}>
                  <button
                    type="button"
                    className={styles.listItem}
                    aria-current={entry.id === mail.id || undefined}
                    onClick={() => setOpenId(entry.id)}
                  >
                    <span className={styles.strong}>{entry.from}</span>
                    <span>{entry.subject}</span>
                    <span className={styles.badges}>
                      <Badge tone="accent">{labels[entry.category]}</Badge>
                      {entry.action && !state.handled.includes(entry.id) && <Badge tone="warn">Needs action</Badge>}
                      {state.handled.includes(entry.id) && <Badge tone="good">Handled</Badge>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </Card>

          <Card title={mail.subject} description={`${mail.from} (${mail.address}), ${formatDate(addDays(state.today, -mail.daysAgo))}`}>
            <p>{mail.body}</p>
            <div className={styles.summary}>
              <p>
                <span className={styles.strong}>Summary:</span> {mail.summary}
              </p>
              {mail.action && <p className={styles.muted}>Suggested action: {mail.action}</p>}
              <SimulatedNote />
            </div>

            {app && (
              <Row>
                <p>
                  Your application: <span className={styles.strong}>{app.title}</span> (
                  {OUTCOMES[app.outcome ?? 'applied'].toLowerCase()})
                </p>
                {mail.outcome && mail.outcome !== app.outcome && (
                  <DemoButton
                    icon="check"
                    onClick={() => {
                      dispatch({ type: 'outcome', id: app.id, outcome: mail.outcome! });
                      toast(`${app.company} moved to ${OUTCOMES[mail.outcome!].toLowerCase()}.`);
                    }}
                  >
                    Record as {OUTCOMES[mail.outcome].toLowerCase()}
                  </DemoButton>
                )}
                <DemoButton variant="ghost" onClick={() => go('applications')}>
                  Open board
                </DemoButton>
              </Row>
            )}

            {reply !== undefined && !handled && (
              <Field label="Your reply">
                <textarea
                  rows={8}
                  value={reply}
                  onChange={event => dispatch({ type: 'reply', id: mail.id, text: event.target.value })}
                />
              </Field>
            )}
            {reply !== undefined && handled && (
              <>
                <h3 className={styles.subhead}>Your reply (marked as sent in this sample)</h3>
                <p className={styles.document}>{reply}</p>
              </>
            )}

            <Row>
              {!handled && reply === undefined && (
                <DemoButton
                  variant="primary"
                  icon="sparkles"
                  busy={busy.has(`reply-${mail.id}`)}
                  onClick={() => {
                    const text = draftReply(mail, state.profile);
                    runAi(`reply-${mail.id}`, () => dispatch({ type: 'reply', id: mail.id, text }));
                  }}
                >
                  Draft a reply
                </DemoButton>
              )}
              {!handled && reply !== undefined && (
                <DemoButton
                  variant="primary"
                  icon="send"
                  disabled={!reply.trim()}
                  onClick={() => {
                    dispatch({ type: 'handled', id: mail.id });
                    setTab('all');
                    setOpenId(mail.id);
                    toast('Reply marked as sent. No email leaves this demo.');
                  }}
                >
                  Send reply
                </DemoButton>
              )}
              <DemoButton
                onClick={() => {
                  dispatch({ type: 'handled', id: mail.id });
                  toast(handled ? 'Moved back to open mail.' : 'Marked as handled.');
                }}
              >
                {handled ? 'Reopen' : 'Mark handled'}
              </DemoButton>
            </Row>
          </Card>
        </div>
      )}
    </>
  );
};
