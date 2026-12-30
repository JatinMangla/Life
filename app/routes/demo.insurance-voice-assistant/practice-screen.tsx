import { useState } from 'react';
import { Badge, Card, DemoButton, Field, Grid, Meter, PageHeader } from '~/components/demo';
import { SimulatedNote, useApp } from './context';
import { feedback, scenarioById, scenarios } from './practice';
import styles from './voice.module.css';

export function PracticeScreen() {
  const { practice, practise } = useApp();
  const [answer, setAnswer] = useState('');

  if (!practice) {
    return (
      <>
        <PageHeader
          title="Sales practice"
          description="Talk to an AI client who plays a role. You get feedback on what you actually wrote."
        />
        <Grid min={260} data-tour="practice">
          {scenarios.map(scenario => (
            <Card key={scenario.id} title={scenario.title} actions={<Badge>{scenario.level}</Badge>}>
              <p className={styles.grow}>{scenario.situation}</p>
              <DemoButton
                variant="primary"
                aria-label={`Start talk: ${scenario.title}`}
                onClick={() => {
                  setAnswer('');
                  practise({ type: 'start', scenarioId: scenario.id });
                }}
              >
                Start talk
              </DemoButton>
            </Card>
          ))}
        </Grid>
      </>
    );
  }

  const scenario = scenarioById(practice.scenarioId);
  const result = practice.finished ? feedback(practice) : undefined;
  const send = () => {
    practise({ type: 'say', text: answer });
    setAnswer('');
  };

  return (
    <>
      <PageHeader
        title="Sales practice"
        description={scenario.situation}
        actions={
          <DemoButton icon="back" onClick={() => practise({ type: 'leave' })}>
            Other scenarios
          </DemoButton>
        }
      />
      <div className={styles.practice}>
        <Card title={`Talk with ${scenario.client}`} icon="chat" data-tour="practice">
          <SimulatedNote>Simulated AI client: scripted replies that react to your words.</SimulatedNote>
          <div className={styles.talk} role="log" aria-label="Practice talk">
            {practice.turns.map((turn, index) => (
              <div key={index} className={styles.message} data-from={turn.from === 'you' ? 'you' : 'assistant'}>
                <p className={styles.who}>{turn.from === 'you' ? 'You' : scenario.client}</p>
                <p className={styles.bubble}>{turn.text}</p>
              </div>
            ))}
          </div>
          {!practice.finished && (
            <form
              className={styles.column}
              onSubmit={event => {
                event.preventDefault();
                send();
              }}
            >
              <Field label="Your answer">
                <textarea value={answer} onChange={event => setAnswer(event.target.value)} />
              </Field>
              <div className={styles.attachActions}>
                <DemoButton variant="primary" type="submit" icon="send" disabled={!answer.trim()}>
                  Reply
                </DemoButton>
                <DemoButton onClick={() => setAnswer(scenario.samples[practice.answers.length]!)}>
                  Use a sample answer
                </DemoButton>
                <DemoButton
                  variant="ghost"
                  disabled={!practice.answers.length}
                  onClick={() => practise({ type: 'finish' })}
                >
                  Finish and get feedback
                </DemoButton>
              </div>
            </form>
          )}
        </Card>

        {result ? (
          <Card title="Feedback" icon="star" description="Worked out from your answers in this talk">
            {result.skills.map(skill => (
              <div key={skill.id}>
                <Meter
                  label={skill.label}
                  value={skill.count}
                  max={practice.answers.length}
                  text={`${skill.count} of ${practice.answers.length}`}
                  tone={skill.count ? 'good' : 'warn'}
                />
                {!skill.count && <p className={styles.sub}>Try this: {skill.tip}</p>}
              </div>
            ))}
            <p className={styles.verdict} data-bad={result.promised}>
              {result.promised
                ? 'You suggested a return the brochure does not promise. Say only what is written as guaranteed.'
                : 'You did not promise a return.'}
            </p>
            <p className={styles.verdict} data-bad={result.pushed}>
              {result.pushed
                ? 'Some words pushed the client. Give them time to decide.'
                : 'You did not push the client.'}
            </p>
            <DemoButton
              variant="primary"
              icon="refresh"
              onClick={() => practise({ type: 'start', scenarioId: scenario.id })}
            >
              Try again
            </DemoButton>
          </Card>
        ) : (
          <Card title="What good looks like" icon="info">
            <ul className={styles.bullets}>
              <li>Show you heard the worry.</li>
              <li>Ask before you explain.</li>
              <li>Use plan facts, and promise nothing the brochure does not.</li>
              <li>Offer a next step without rushing.</li>
            </ul>
          </Card>
        )}
      </div>
    </>
  );
}
