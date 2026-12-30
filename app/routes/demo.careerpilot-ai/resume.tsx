import { Badge, Card, DemoButton, Meter, PageHeader, Row, useDemo } from '~/components/demo';
import { SimulatedNote, useApp } from './context';
import { findings } from './data';
import { resumeScores } from './logic';
import styles from './careerpilot.module.css';

export const Resume = () => {
  const { state, dispatch, busy, runAi } = useApp();
  const { toast } = useDemo();
  const scores = resumeScores(state);
  const open = findings.filter(finding => !state.reviewed[finding.id]);
  const line = (id: string) => {
    const finding = findings.find(entry => entry.id === id)!;
    const changed = state.reviewed[id] === 'accepted';

    return changed ? <mark>{finding.rewrite}</mark> : finding.current;
  };

  return (
    <>
      <PageHeader
        title="Resume review"
        description="Checked against what recruiters and applicant tracking systems screen for."
        actions={
          <DemoButton
            variant="primary"
            icon="refresh"
            busy={busy.has('validate')}
            onClick={() =>
              runAi('validate', () => toast(`Review complete: ${scores.overall} out of 100, ${open.length} findings open.`))
            }
          >
            Validate again
          </DemoButton>
        }
      />

      <div className={styles.split}>
        <div className={styles.column}>
          <Card title="Score">
            <Meter label="Overall" value={scores.overall} text={`${scores.overall} of 100`} tone={scores.overall >= 75 ? 'good' : 'warn'} />
            <Meter label="ATS compatibility" value={scores.ats} text={`${scores.ats} of 100`} tone={scores.ats >= 75 ? 'good' : 'warn'} />
          </Card>

          <Card title={`Findings: ${open.length} open`} description="Accept a rewrite to use it, or keep your own wording.">
            <ul className={styles.changes}>
              {findings.map(finding => {
                const verdict = state.reviewed[finding.id];

                return (
                  <li key={finding.id} className={styles.change}>
                    <div className={styles.changeHead}>
                      <h3 className={styles.subhead}>{finding.issue}</h3>
                      <Badge tone={verdict === 'accepted' ? 'good' : verdict ? 'neutral' : 'accent'}>
                        {verdict === 'accepted' ? 'Accepted' : verdict ? 'Kept yours' : finding.area}
                      </Badge>
                    </div>
                    {!verdict && (
                      <>
                        <p className={styles.before}>{finding.current}</p>
                        <p>{finding.rewrite}</p>
                        {finding.check && <p className={styles.caution}>{finding.check}</p>}
                      </>
                    )}
                    <Row>
                      {verdict ? (
                        <DemoButton
                          variant="ghost"
                          aria-label={`Undo: ${finding.issue}`}
                          onClick={() => dispatch({ type: 'review', id: finding.id })}
                        >
                          Undo
                        </DemoButton>
                      ) : (
                        <>
                          <DemoButton
                            icon="check"
                            aria-label={`Accept rewrite: ${finding.issue}`}
                            onClick={() => {
                              dispatch({ type: 'review', id: finding.id, verdict: 'accepted' });
                              toast(`Rewrite used. Score up by ${finding.gain}.`);
                            }}
                          >
                            Accept rewrite
                          </DemoButton>
                          <DemoButton
                            variant="ghost"
                            aria-label={`Keep mine: ${finding.issue}`}
                            onClick={() => dispatch({ type: 'review', id: finding.id, verdict: 'dismissed' })}
                          >
                            Keep mine
                          </DemoButton>
                        </>
                      )}
                    </Row>
                  </li>
                );
              })}
            </ul>
            <SimulatedNote />
          </Card>
        </div>

        <Card title="Your resume" description="Accepted rewrites are highlighted.">
          <div className={styles.resume}>
            <p className={styles.strong}>{state.profile.name}</p>
            <p>
              {state.profile.role} · {state.profile.email}
            </p>
            <h3 className={styles.subhead}>Experience</h3>
            <p className={styles.strong}>Frontend engineer, Harrow Lane Retail</p>
            <ul>
              <li>{line('f1')}</li>
              <li>{line('f2')}</li>
              <li>{line('f3')}</li>
            </ul>
            <p className={styles.strong}>Web developer, Copse Digital</p>
            <ul>
              <li>{line('f4')}</li>
              <li>Built client websites with responsive layouts.</li>
            </ul>
            <h3 className={styles.subhead}>Skills</h3>
            <p>{line('f5')}</p>
          </div>
        </Card>
      </div>
    </>
  );
};
