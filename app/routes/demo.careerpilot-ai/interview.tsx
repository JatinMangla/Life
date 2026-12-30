import { useState } from 'react';
import {
  Badge,
  Card,
  DataTable,
  DemoButton,
  Field,
  Meter,
  PageHeader,
  Row,
} from '~/components/demo';
import { formatDate } from '~/utils/demo';
import { SimulatedNote, useApp } from './context';
import { average, visibleJobs } from './logic';
import { interviewQuestions, scoreAnswer } from './writing';
import styles from './careerpilot.module.css';

const tone = (score: number) => (score >= 75 ? 'good' : score >= 55 ? 'warn' : 'bad');

export const Interview = () => {
  const { state, dispatch, busy, runAi } = useApp();
  const [picked, setPicked] = useState(state.tailorJobId);
  const [answer, setAnswer] = useState('');
  const jobs = visibleJobs(state);
  const session = state.interview;
  const job = state.jobs.find(entry => entry.id === session?.jobId);
  const questions = job ? interviewQuestions(job) : [];
  const turns = session?.turns ?? [];
  const question = questions[turns.length];
  const thinking = busy.has('interview');

  const send = () => {
    if (!question) return;
    const turn = { question: question.text, answer: answer.trim(), feedback: scoreAnswer(question, answer) };
    const last = turns.length === questions.length - 1;
    runAi('interview', () => {
      dispatch({ type: 'interviewAnswer', turn, last });
      setAnswer('');
    });
  };

  return (
    <>
      <PageHeader
        title="Mock interview"
        description="A text interview for a job you choose. The real app also offers voice and video."
        actions={
          session && (
            <DemoButton
              icon="x"
              onClick={() => {
                dispatch({ type: 'interviewEnd' });
                setAnswer('');
              }}
            >
              {question ? 'End interview' : 'New interview'}
            </DemoButton>
          )
        }
      />

      {!session && (
        <Card title="Start an interview" data-tour="interview">
          <Field label="Role to practise for">
            <select value={picked} onChange={event => setPicked(event.target.value)}>
              {jobs.map(entry => (
                <option key={entry.id} value={entry.id}>
                  {entry.title} at {entry.company}
                </option>
              ))}
            </select>
          </Field>
          <Row>
            <DemoButton
              variant="primary"
              icon="mic"
              busy={thinking}
              onClick={() => {
                const jobId = jobs.some(entry => entry.id === picked) ? picked : jobs[0]!.id;
                runAi('interview', () => dispatch({ type: 'interviewStart', jobId }));
              }}
              disabled={!jobs.length}
            >
              Start interview
            </DemoButton>
          </Row>
          <SimulatedNote />
        </Card>
      )}

      {session && job && (
        <Card
          title={`${job.title} at ${job.company}`}
          description={`${turns.length} of ${questions.length} questions answered`}
          data-tour="interview"
        >
          <SimulatedNote />
          <ol className={styles.turns}>
            {turns.map((turn, index) => (
              <li key={turn.question}>
                <h3 className={styles.subhead}>
                  Question {index + 1}: {turn.question}
                </h3>
                <p className={styles.answer}>{turn.answer}</p>
                <Meter label="Score" value={turn.feedback.score} text={`${turn.feedback.score} of 100`} tone={tone(turn.feedback.score)} />
                <div className={styles.prosCons}>
                  <ul className={styles.points} data-kind="pro" aria-label="What worked">
                    {turn.feedback.strengths.map(item => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                  <ul className={styles.points} data-kind="con" aria-label="What to improve">
                    {turn.feedback.improvements.map(item => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
                <p className={styles.muted}>Likely follow-up: {turn.feedback.followUp}</p>
              </li>
            ))}
          </ol>

          {question ? (
            <>
              <h3 className={styles.question}>
                Question {turns.length + 1}: {question.text}
              </h3>
              <Field label="Your answer" hint="Try a short answer, then a detailed one, and compare the feedback.">
                <textarea rows={5} value={answer} onChange={event => setAnswer(event.target.value)} />
              </Field>
              <Row>
                <DemoButton variant="primary" icon="send" busy={thinking} disabled={!answer.trim()} onClick={send}>
                  Submit answer
                </DemoButton>
              </Row>
            </>
          ) : (
            <div className={styles.summary}>
              <h3 className={styles.question}>Overall score: {average(turns)} of 100</h3>
              <p>
                Best answer: question {turns.indexOf([...turns].sort((a, b) => b.feedback.score - a.feedback.score)[0]!) + 1}. Practise next:{' '}
                {[...turns].sort((a, b) => a.feedback.score - b.feedback.score)[0]!.feedback.improvements[0]?.toLowerCase() ??
                  'keep answers this specific.'}
              </p>
            </div>
          )}
        </Card>
      )}

      <Card title="Past sessions">
        <DataTable
          label="Past interview sessions"
          rows={state.sessions}
          rowKey={row => `${row.company}-${row.date}-${row.score}-${state.sessions.indexOf(row)}`}
          columns={[
            { id: 'role', header: 'Role', cell: row => `${row.title} at ${row.company}` },
            { id: 'date', header: 'Date', cell: row => formatDate(row.date) },
            { id: 'score', header: 'Score', align: 'end', cell: row => <Badge tone={tone(row.score)}>{row.score}</Badge> },
          ]}
        />
      </Card>
    </>
  );
};
