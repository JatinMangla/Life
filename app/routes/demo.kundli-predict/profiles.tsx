import { useState } from 'react';
import type { FormEvent } from 'react';
import {
  Badge,
  Card,
  DemoButton,
  Field,
  Grid,
  Modal,
  PageHeader,
  Row,
  Stack,
  useDemo,
} from '~/components/demo';
import { formatDate } from '~/utils/demo';
import {
  chartById,
  clockText,
  dayAt,
  dayTimings,
  karanaName,
  personalDay,
  planetOf,
  runningDashas,
  weekdayOf,
} from './astro';
import {
  label,
  nakshatraName,
  pakshaName,
  planetName,
  signName,
  tithiName,
} from './i18n';
import { TARABALA9, VARA_NAMES, YOGA_NAMES } from './names';
import { birthText, useKundli } from './shared';
import type { Profile } from './types';
import styles from './kundli.module.css';

export const qualityTone = { favourable: 'good', mixed: 'warn', caution: 'bad' } as const;
export const qualityText = {
  favourable: 'Favourable day',
  mixed: 'Mixed day',
  caution: 'Day for caution',
} as const;

const PLACES = [
  'Ahmedabad',
  'Bengaluru',
  'Chennai',
  'Delhi',
  'Hyderabad',
  'Jaipur',
  'Kolkata',
  'Lucknow',
  'Mumbai',
  'Pune',
];

const emptyForm = {
  name: '',
  gender: 'female' as Profile['gender'],
  date: '1996-05-12',
  time: '10:30',
  place: 'Delhi',
};

const ProfileCard = ({ profile }: { profile: Profile }) => {
  const { state, dispatch, today, lang } = useKundli();
  const { go, toast } = useDemo();
  const chart = chartById(profile.chartId);
  const moon = planetOf(chart, 'Moon');
  const active = profile.id === state.activeId;
  const day = personalDay(chart, dayAt(today));
  const dasha = runningDashas(chart, today).slice(0, 2);

  return (
    <article className={styles.profile} data-active={active}>
      <Row className={styles.spread}>
        <h3>{profile.name}</h3>
        {active && (
          <Badge tone="accent" icon="check">
            Selected
          </Badge>
        )}
      </Row>
      <p className={styles.muted}>
        {birthText(profile.birth)} · {profile.place}
      </p>
      {profile.borrowed ? (
        <p className={styles.muted}>
          <Badge tone="warn" icon="info">
            Sample chart
          </Badge>{' '}
          Showing {chart.name}’s chart, not one calculated from these details.
        </p>
      ) : (
        <p className={styles.muted}>
          {label(lang, 'lagna')} {signName(lang, chart.lagna.sign)} ·{' '}
          {label(lang, 'moonSign')} {signName(lang, moon.sign)} ·{' '}
          {nakshatraName(lang, moon.nakshatra)}
        </p>
      )}
      <Row>
        <Badge tone={qualityTone[day.quality]}>{qualityText[day.quality]}</Badge>
        <span className={styles.muted}>
          {TARABALA9[day.taraIndex]!.name[lang]} tara ·{' '}
          {dasha.map(period => planetName(lang, period.lord)).join(' – ')} dasha
        </span>
      </Row>
      <Row className={styles.profileActions}>
        <DemoButton
          aria-label={`Open kundli for ${profile.name}`}
          onClick={() => {
            dispatch({ type: 'select', id: profile.id });
            go('kundli');
          }}
        >
          Open kundli
        </DemoButton>
        {!active && (
          <DemoButton
            variant="ghost"
            aria-label={`Select ${profile.name}`}
            onClick={() => {
              dispatch({ type: 'select', id: profile.id });
              toast(`${profile.name} is now the selected profile.`);
            }}
          >
            Select
          </DemoButton>
        )}
        {state.profiles.length > 1 && (
          <DemoButton
            variant="ghost"
            icon="trash"
            aria-label={`Remove ${profile.name}`}
            onClick={() => {
              dispatch({ type: 'remove', id: profile.id });
              toast(`${profile.name} removed. Reset the demo to restore it.`);
            }}
          />
        )}
      </Row>
    </article>
  );
};

const Panchang = () => {
  const { today, lang } = useKundli();
  const day = dayAt(today);
  const timings = dayTimings(day);
  const rows = [
    ['Tithi', `${pakshaName(day.tithi)} ${tithiName(lang, day.tithi)}`],
    ['Vara', VARA_NAMES[weekdayOf(day.date)]![lang]],
    ['Nakshatra', nakshatraName(lang, day.nakshatra)],
    ['Yoga', YOGA_NAMES[day.yoga]],
    ['Karana', karanaName(day.karana)],
    ['Sunrise', clockText(day.sunrise)],
    ['Sunset', clockText(day.sunset)],
    ['Rahu kaal', timings.rahuKaal],
    ['Abhijit', timings.abhijit ?? 'Not used on Wednesdays'],
  ];

  return (
    <Card
      title={label(lang, 'today')}
      description={`${formatDate(day.date, { weekday: 'long', day: 'numeric', month: 'long' })}, New Delhi`}
      icon="sun"
    >
      <dl className={styles.facts}>
        {rows.map(([term, value]) => (
          <div key={term}>
            <dt>{term}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
};

export const Profiles = () => {
  const { state, dispatch, lang } = useKundli();
  const { toast } = useDemo();
  const [form, setForm] = useState<typeof emptyForm>();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!form?.name.trim()) return;
    dispatch({
      type: 'add',
      profile: {
        name: form.name.trim(),
        gender: form.gender,
        birth: `${form.date}T${form.time}`,
        place: form.place,
      },
    });
    toast(`${form.name.trim()} saved and selected. It shows a sample chart.`);
    setForm(undefined);
  };

  const set = (change: Partial<typeof emptyForm>) =>
    setForm(current => current && { ...current, ...change });

  return (
    <Stack>
      <PageHeader
        title={label(lang, 'profiles')}
        description="Save birth details once, then open the chart, dashas and readings."
        actions={
          <DemoButton variant="primary" icon="plus" onClick={() => setForm(emptyForm)}>
            New profile
          </DemoButton>
        }
      />
      <div className={styles.split}>
        <Card
          title={label(lang, 'saved')}
          description={`${state.profiles.length} saved in this browser tab`}
          icon="users"
          data-tour="profiles"
        >
          <Grid min={250}>
            {state.profiles.map(profile => (
              <ProfileCard key={profile.id} profile={profile} />
            ))}
          </Grid>
        </Card>
        <Panchang />
      </div>

      <Modal open={!!form} title="New profile" onClose={() => setForm(undefined)}>
        {form && (
          <form className={styles.form} onSubmit={submit}>
            <p className={styles.notice}>
              The real app calculates a chart from these details. This demo does not, so
              the new profile will show a clearly marked sample chart.
            </p>
            <Field label="Full name">
              <input
                required
                maxLength={40}
                autoComplete="off"
                value={form.name}
                onChange={event => set({ name: event.target.value })}
              />
            </Field>
            <Field label="Gender">
              <select
                value={form.gender}
                onChange={event =>
                  set({ gender: event.target.value as Profile['gender'] })
                }
              >
                <option value="female">Female</option>
                <option value="male">Male</option>
                <option value="other">Other</option>
              </select>
            </Field>
            <Grid min={180}>
              <Field label="Birth date">
                <input
                  type="date"
                  required
                  min="1900-01-01"
                  max="2030-12-31"
                  value={form.date}
                  onChange={event => set({ date: event.target.value })}
                />
              </Field>
              <Field label="Birth time">
                <input
                  type="time"
                  required
                  value={form.time}
                  onChange={event => set({ time: event.target.value })}
                />
              </Field>
            </Grid>
            <Field label="Birth place">
              <select
                value={form.place}
                onChange={event => set({ place: event.target.value })}
              >
                {PLACES.map(place => (
                  <option key={place}>{place}</option>
                ))}
              </select>
            </Field>
            <Row className={styles.formActions}>
              <DemoButton onClick={() => setForm(undefined)}>Cancel</DemoButton>
              <DemoButton variant="primary" type="submit">
                Save profile
              </DemoButton>
            </Row>
          </form>
        )}
      </Modal>
    </Stack>
  );
};
