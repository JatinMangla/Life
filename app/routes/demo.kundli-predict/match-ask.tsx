import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import {
  Badge,
  Card,
  DemoButton,
  EmptyState,
  Field,
  Grid,
  Meter,
  PageHeader,
  Row,
  Stack,
} from '~/components/demo';
import { chartById, planetOf } from './astro';
import { label, nakshatraName, signName } from './i18n';
import { matchKundlis } from './matching';
import type { KootaScore, MatchResult } from './matching';
import { KOOTA_INFO } from './names';
import { compose, SUGGESTIONS } from './readings';
import { ProfilePicker, SampleNotice, useKundli } from './shared';
import type { Lang, Profile } from './types';
import styles from './kundli.module.css';

const verdicts: Record<MatchResult['verdict'], [string, 'good' | 'warn' | 'bad']> = {
  excellent: ['Excellent match', 'good'],
  good: ['Good match', 'good'],
  average: ['Acceptable, check the doshas', 'warn'],
  poor: ['Weak match by gunas', 'bad'],
};

/** Simulated thinking time, cleared if the visitor leaves first. */
function useDelayed() {
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [pending, setPending] = useState('');

  useEffect(() => () => clearTimeout(timer.current), []);

  const run = (what: string, done: () => void) => {
    clearTimeout(timer.current);
    setPending(what);
    timer.current = setTimeout(() => {
      setPending('');
      done();
    }, 900);
  };

  const cancel = () => {
    clearTimeout(timer.current);
    setPending('');
  };

  return { pending, run, cancel };
}

const moonLine = (lang: Lang, profile: Profile) => {
  const moon = planetOf(chartById(profile.chartId), 'Moon');
  return `${signName(lang, moon.sign)} Moon, ${nakshatraName(lang, moon.nakshatra)} pada ${moon.pada}`;
};

const matchReading = (groom: Profile, bride: Profile, result: MatchResult) => {
  const strong = result.kootas.filter(k => k.score === k.max);
  const weak = result.kootas.filter(k => k.score < k.max / 2);
  const names = (list: KootaScore[]) => list.map(k => KOOTA_INFO[k.key].name.en).join(', ');

  return [
    `${groom.name} and ${bride.name} score ${result.total} of 36.`,
    strong.length
      ? `Full marks come in ${names(strong)}. These are the areas the two charts support without effort.`
      : 'No koota scores full marks.',
    weak.length
      ? `${names(weak)} scored under half. ${weak.map(k => `${KOOTA_INFO[k.key].name.en} concerns ${KOOTA_INFO[k.key].about.en.toLowerCase()}`).join('; ')}.`
      : 'No koota scored under half.',
    result.activeDoshas.length
      ? `Still active after the classical exceptions: ${result.activeDoshas.map(d => d.replace(/-/g, ' ')).join(', ')}. Talk these through before relying on the total.`
      : 'No major dosha remains active after the classical exceptions.',
  ];
};

export const Match = () => {
  const { state, dispatch, lang } = useKundli();
  const [readingFor, setReadingFor] = useState('');
  const { pending, run, cancel } = useDelayed();
  const find = (id: string) =>
    state.profiles.find(profile => profile.id === id) ?? state.profiles[0]!;
  const groom = find(state.groomId);
  const bride = find(state.brideId);
  const pair = `${groom.id}+${bride.id}`;
  const same = groom.id === bride.id;
  const result = matchKundlis(chartById(groom.chartId), chartById(bride.chartId));
  const [verdict, tone] = verdicts[result.verdict];

  const picker = (title: string, value: string, key: 'groomId' | 'brideId') => (
    <Field label={title}>
      <select
        value={value}
        onChange={event => {
          cancel();
          dispatch({ type: 'match', [key]: event.target.value });
        }}
      >
        {state.profiles.map(profile => (
          <option key={profile.id} value={profile.id}>
            {profile.name}
            {profile.borrowed ? ' (sample chart)' : ''}
          </option>
        ))}
      </select>
    </Field>
  );

  return (
    <Stack>
      <PageHeader
        title={label(lang, 'match')}
        description="Ashtakoota out of 36 gunas, with dosha cancellations, Manglik parity, Rajju and Vedha."
      />
      <Card title={label(lang, 'choose')}>
        <Grid min={220}>
          {picker('Groom', groom.id, 'groomId')}
          {picker('Bride', bride.id, 'brideId')}
        </Grid>
      </Card>

      {same ? (
        <EmptyState title="Choose two different profiles to match." icon="users" />
      ) : (
        <>
          {(groom.borrowed || bride.borrowed) && (
            <p className={styles.notice} role="note">
              <strong>Sample chart.</strong> A profile you added borrows a sample chart,
              so this score does not describe the details you entered.
            </p>
          )}
          <Card title={label(lang, 'score')} data-tour="score">
            <div className={styles.score}>
              <p className={styles.total}>
                <strong>{result.total}</strong> of 36
              </p>
              <Stack>
                <Badge tone={tone}>{verdict}</Badge>
                <p className={styles.muted}>
                  {groom.name}: {moonLine(lang, groom)}
                  <br />
                  {bride.name}: {moonLine(lang, bride)}
                </p>
              </Stack>
            </div>
          </Card>

          <Card title={label(lang, 'kootas')} data-tour="kootas">
            <Grid min={260}>
              {result.kootas.map(koota => (
                <div key={koota.key} className={styles.koota}>
                  <Meter
                    label={KOOTA_INFO[koota.key].name[lang]}
                    value={koota.score}
                    max={koota.max}
                    text={`${koota.score} of ${koota.max}`}
                    tone={
                      koota.score === koota.max
                        ? 'good'
                        : koota.score === 0
                          ? 'bad'
                          : 'warn'
                    }
                  />
                  <p className={styles.muted}>{KOOTA_INFO[koota.key].about[lang]}</p>
                  <p className={styles.muted}>{koota.detail}</p>
                  {koota.cancelledBy && (
                    <Row>
                      <Badge tone="good" icon="check">
                        Dosha cancelled
                      </Badge>
                      <span className={styles.muted}>{koota.cancelledBy}</span>
                    </Row>
                  )}
                </div>
              ))}
            </Grid>
          </Card>

          <Card title={label(lang, 'checks')}>
            <Grid min={200}>
              <div className={styles.koota}>
                <h3>Manglik</h3>
                <p>
                  Groom {result.manglik.groom ? 'yes' : 'no'}, bride{' '}
                  {result.manglik.bride ? 'yes' : 'no'}
                </p>
                <Badge tone={result.manglik.balanced ? 'good' : 'warn'}>
                  {result.manglik.balanced ? 'Balanced' : 'Mismatch'}
                </Badge>
              </div>
              <div className={styles.koota}>
                <h3>Rajju</h3>
                <p>
                  {result.rajju.same
                    ? `Both in ${result.rajju.part}`
                    : 'Different groups'}
                </p>
                <Badge tone={result.rajju.same ? 'warn' : 'good'}>
                  {result.rajju.same ? 'Rajju dosha' : 'Clear'}
                </Badge>
              </div>
              <div className={styles.koota}>
                <h3>Vedha</h3>
                <p>{result.vedha ? 'The birth stars obstruct' : 'No obstruction'}</p>
                <Badge tone={result.vedha ? 'warn' : 'good'}>
                  {result.vedha ? 'Present' : 'Clear'}
                </Badge>
              </div>
            </Grid>
          </Card>

          <Card title="Reading beyond the score" icon="sparkles">
            {readingFor === pair ? (
              <div className={styles.explain} aria-live="polite">
                <Badge icon="info">Simulated AI reply</Badge>
                {matchReading(groom, bride, result).map(line => (
                  <p key={line}>{line}</p>
                ))}
              </div>
            ) : (
              <DemoButton
                variant="primary"
                icon="sparkles"
                className={styles.start}
                busy={pending === pair}
                onClick={() => run(pair, () => setReadingFor(pair))}
              >
                {pending === pair ? 'Reading both charts' : 'Get a reading'}
              </DemoButton>
            )}
          </Card>
        </>
      )}
    </Stack>
  );
};

export const Ask = () => {
  const { state, dispatch, profile, chart, lang, today } = useKundli();
  const [question, setQuestion] = useState('');
  const { pending, run, cancel } = useDelayed();
  const [askedFor, setAskedFor] = useState('');
  const messages = state.history[profile.id] ?? [];
  const busy = askedFor === profile.id ? pending : '';

  const ask = (text: string) => {
    const asked = text.trim();
    if (!asked || busy) return;
    const profileId = profile.id;
    const previous = messages.at(-1)?.topic;
    setQuestion('');
    setAskedFor(profileId);
    run(asked, () =>
      dispatch({
        type: 'answer',
        profileId,
        message: {
          question: asked,
          ...compose(chart, asked, today, lang, previous),
        },
      })
    );
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    ask(question);
  };

  return (
    <Stack>
      <PageHeader
        title={label(lang, 'ask')}
        description={`Questions are answered from ${profile.name}’s placements, running dasha and transits.`}
        actions={<ProfilePicker />}
      />
      <SampleNotice />
      <Card
        title={label(lang, 'conversation')}
        description="Simulated AI replies, built from the chart. The real app sends the chart to a language model."
        icon="chat"
        data-tour="ask"
        actions={
          messages.length > 0 && (
            <DemoButton
              variant="ghost"
              icon="trash"
              onClick={() => {
                cancel();
                dispatch({ type: 'clearHistory', profileId: profile.id });
              }}
            >
              Clear
            </DemoButton>
          )
        }
      >
        <div className={styles.chat} aria-live="polite">
          {messages.length === 0 && !busy && (
            <EmptyState title="Pick a question below, or write your own." icon="chat" />
          )}
          {messages.map(message => (
            <article key={message.id} className={styles.exchange}>
              <h3 className={styles.question}>{message.question}</h3>
              <div className={styles.answer}>
                {message.answer.map(line => (
                  <p key={line}>{line}</p>
                ))}
              </div>
            </article>
          ))}
          {busy && (
            <article className={styles.exchange}>
              <h3 className={styles.question}>{busy}</h3>
              <p className={styles.muted}>Reading the chart…</p>
            </article>
          )}
        </div>
        <div className={styles.suggestions} role="group" aria-label="Suggested questions">
          {SUGGESTIONS.map(suggestion => (
            <DemoButton key={suggestion} disabled={!!busy} onClick={() => ask(suggestion)}>
              {suggestion}
            </DemoButton>
          ))}
        </div>
        <form className={styles.composer} onSubmit={submit}>
          <Field label="Ask about career, marriage, money, health, travel or timing">
            <input
              value={question}
              maxLength={200}
              autoComplete="off"
              onChange={event => setQuestion(event.target.value)}
            />
          </Field>
          <DemoButton
            variant="primary"
            icon="send"
            type="submit"
            busy={!!busy}
            disabled={!question.trim()}
          >
            Ask
          </DemoButton>
        </form>
        {lang === 'hi' && (
          <p className={styles.muted}>
            Planet and sign names follow your language. Demo replies are written in
            English.
          </p>
        )}
      </Card>
    </Stack>
  );
};
