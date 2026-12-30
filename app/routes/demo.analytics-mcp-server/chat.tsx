import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import {
  Badge,
  Card,
  DemoButton,
  DemoIcon,
  Field,
  PageHeader,
  Row,
  useDemo,
} from '~/components/demo';
import { suggestions } from './script';
import type { Reply } from './script';
import { Thumbnails, ToolStep } from './shared';
import styles from './analytics.module.css';

export type Message =
  | { id: number; from: 'you'; text: string }
  | { id: number; from: 'assistant'; reply: Reply; decided?: 'confirmed' | 'cancelled' };

export interface Thinking {
  reply: Reply;
  /** How many tool calls have been revealed so far. */
  shown: number;
}

export interface ChatProps {
  messages: readonly Message[];
  thinking: Thinking | null;
  onAsk: (question: string) => void;
  onDecide: (messageId: number, confirm: boolean) => void;
  onClear: () => void;
}

export const Chat = ({ messages, thinking, onAsk, onDecide, onClear }: ChatProps) => {
  const { go } = useDemo();
  const [draft, setDraft] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  const busy = !!thinking;

  useEffect(() => {
    // Only the thread scrolls, so the screen does not jump under the visitor.
    const thread = endRef.current?.parentElement;
    if (thread) thread.scrollTop = thread.scrollHeight;
  }, [messages.length, thinking?.shown, busy]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!draft.trim() || busy) return;
    onAsk(draft.trim());
    setDraft('');
  };

  return (
    <>
      <PageHeader
        title="Ask about your team"
        description="Claude answers by calling the server's tools. Open any call to see what went in and what came back."
        actions={
          <>
            <Badge icon="sparkles">Simulated AI reply</Badge>
            <DemoButton icon="trash" onClick={onClear} disabled={busy || !messages.length}>
              Clear chat
            </DemoButton>
          </>
        }
      />

      <div className={styles.chatLayout}>
        <Card aria-label="Conversation" className={styles.chat}>
          <div
            className={styles.thread}
            role="log"
            aria-label="Messages"
            // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- scrollable region
            tabIndex={0}
          >
            {!messages.length && !thinking && (
              <div className={styles.hello}>
                <DemoIcon name="chat" size={28} />
                <p>Pick a question, or type your own.</p>
                <p className={styles.small}>
                  Try the time claim: it shows a preview first and writes only when you confirm.
                </p>
              </div>
            )}

            {messages.map(message =>
              message.from === 'you' ? (
                <p key={message.id} className={styles.you}>
                  {message.text}
                </p>
              ) : (
                <div key={message.id} className={styles.assistant}>
                  {message.reply.calls.map((call, index) => (
                    <ToolStep key={index} call={call} />
                  ))}
                  <p>{message.reply.text}</p>
                  {!!message.reply.lines.length && (
                    <ul className={styles.lines}>
                      {message.reply.lines.map(line => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                  )}
                  {!!message.reply.images && <Thumbnails images={message.reply.images} />}
                  {!!message.reply.confirm && !message.decided && (
                    <Row>
                      <DemoButton
                        variant="primary"
                        icon="check"
                        onClick={() => onDecide(message.id, true)}
                      >
                        Confirm and submit
                      </DemoButton>
                      <DemoButton onClick={() => onDecide(message.id, false)}>
                        Cancel
                      </DemoButton>
                    </Row>
                  )}
                  {!!message.decided && (
                    <Row>
                      <Badge tone={message.decided === 'confirmed' ? 'good' : 'neutral'}>
                        {message.decided === 'confirmed' ? 'Confirmed by you' : 'Cancelled'}
                      </Badge>
                    </Row>
                  )}
                  {message.reply.calls.some(call => call.outcome === 'written') && (
                    <Row>
                      <DemoButton icon="shield" onClick={() => go('audit')}>
                        Open the audit log
                      </DemoButton>
                    </Row>
                  )}
                </div>
              )
            )}

            {thinking && (
              <div className={styles.assistant}>
                {thinking.reply.calls.slice(0, thinking.shown).map((call, index) => (
                  <ToolStep key={index} call={call} />
                ))}
                <p className={styles.working}>
                  <span className={styles.dots} aria-hidden="true" />
                  Working…
                </p>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form className={styles.composer} onSubmit={submit} data-tour="composer">
            <Field label="Your question">
              <input
                value={draft}
                onChange={event => setDraft(event.target.value)}
                placeholder="What did Priya work on yesterday?"
                autoComplete="off"
              />
            </Field>
            <DemoButton
              type="submit"
              variant="primary"
              icon="send"
              busy={busy}
              disabled={!draft.trim()}
            >
              Send
            </DemoButton>
          </form>
        </Card>

        <Card
          title="Suggested questions"
          icon="sparkles"
          data-tour="suggest"
          className={styles.suggestCard}
        >
          <ul className={styles.suggestions}>
            {suggestions.map(question => (
              <li key={question}>
                <button type="button" disabled={busy} onClick={() => onAsk(question)}>
                  {question}
                </button>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
};
