import { useState } from 'react';
import {
  Badge,
  Card,
  DataTable,
  EmptyState,
  Field,
  Grid,
  PageHeader,
  Row,
  Segmented,
  Stack,
  Stat,
} from '~/components/demo';
import { addDays } from '~/utils/demo';
import { classes } from '~/utils/style';
import {
  clampDate,
  dashaTimeline,
  degreeText,
  FIRST_DATE,
  isoDate,
  LAST_DATE,
  noonMs,
  planetOf,
  sadeSati,
  transitsOn,
} from './astro';
import { DASHA_YEARS } from './dasha';
import { TRANSIT_EVENTS } from './generated';
import { label, planetName, signName } from './i18n';
import { DASHA_THEMES, TRANSIT_TONE } from './names';
import { longDate, ProfilePicker, SampleNotice, useKundli } from './shared';
import type { DashaPeriod, PlanetId } from './types';
import styles from './kundli.module.css';

const levels = ['Mahadasha', 'Antardasha', 'Pratyantardasha'];

export const Dasha = () => {
  const { chart, profile, lang, today } = useKundli();
  const [open, setOpen] = useState<number | null>();
  const [openSub, setOpenSub] = useState<number | null>();
  const timeline = dashaTimeline(chart);
  const now = noonMs(today);
  const isNow = (period: DashaPeriod) => now >= period.start && now < period.end;
  const currentMd = timeline.findIndex(isNow);
  const expanded = open === undefined ? currentMd : open;

  const chain: DashaPeriod[] = [];
  let level: DashaPeriod[] | undefined = timeline;
  while (level) {
    const current: DashaPeriod | undefined = level.find(isNow);
    if (!current) break;
    chain.push(current);
    level = current.children;
  }

  const range = (period: DashaPeriod) =>
    `${period.start < chart.birthUtcMs ? 'Birth' : longDate(isoDate(period.start))} to ${longDate(isoDate(period.end))}`;
  // Periods that ended before birth were never lived.
  const lived = (periods: DashaPeriod[]) =>
    periods.filter(period => period.end > chart.birthUtcMs);
  const currentMark = (period: DashaPeriod) =>
    isNow(period) && (
      <Badge tone="accent" icon="clock">
        Current
      </Badge>
    );

  return (
    <Stack>
      <PageHeader
        title={label(lang, 'dasha')}
        description={`Vimshottari periods for ${profile.name}, keyed to the Moon at birth.`}
        actions={<ProfilePicker />}
      />
      <SampleNotice />

      <Card title={label(lang, 'running')} icon="clock" data-tour="running">
        <Grid min={220}>
          {chain.map((period, index) => (
            <div key={levels[index]} className={styles.period}>
              <p className={styles.muted}>{levels[index]}</p>
              <h3>{planetName(lang, period.lord)}</h3>
              <p className={styles.muted}>{range(period)}</p>
              <progress
                aria-label={`${levels[index]} elapsed`}
                max={period.end - period.start}
                value={now - period.start}
              />
              <p className={styles.muted}>
                {Math.round(((now - period.start) / (period.end - period.start)) * 100)}%
                elapsed
              </p>
            </div>
          ))}
        </Grid>
        {chain[0] && (
          <p>
            The {planetName(lang, chain[0].lord)} mahadasha is{' '}
            {DASHA_THEMES[chain[0].lord].en}. In this chart{' '}
            {planetName(lang, chain[0].lord)} is in house{' '}
            {planetOf(chart, chain[0].lord).house}.
          </p>
        )}
      </Card>

      <Card
        title={label(lang, 'periods')}
        description="120 years in all. Open a period to see its sub-periods."
      >
        <div className={styles.strip} aria-hidden="true">
          {timeline.map((period, index) => (
            <span
              key={period.lord}
              data-current={index === currentMd}
              style={{ flexGrow: DASHA_YEARS[period.lord] }}
            >
              {planetName(lang, period.lord).slice(0, 2)}
            </span>
          ))}
        </div>
        <ul className={styles.dashaList}>
          {timeline.map((period, index) =>
            period.end <= chart.birthUtcMs ? null : (
              <li key={period.lord} data-current={index === currentMd}>
                <button
                  type="button"
                  className={styles.dashaRow}
                  aria-expanded={expanded === index}
                  onClick={() => {
                    setOpen(expanded === index ? null : index);
                    setOpenSub(undefined);
                  }}
                >
                  <strong>{planetName(lang, period.lord)}</strong>
                  <span className={styles.muted}>{DASHA_YEARS[period.lord]} years</span>
                  <span className={styles.muted}>{range(period)}</span>
                  {currentMark(period)}
                </button>
                {expanded === index && (
                  <ul className={styles.subList}>
                    {lived(period.children!).map((sub, subIndex, all) => {
                      const found = all.findIndex(isNow);
                      const shown = openSub === undefined ? found : openSub;

                      return (
                        <li key={sub.lord}>
                          <button
                            type="button"
                            className={styles.dashaRow}
                            aria-expanded={shown === subIndex}
                            onClick={() =>
                              setOpenSub(shown === subIndex ? null : subIndex)
                            }
                          >
                            <strong>
                              {planetName(lang, period.lord)} –{' '}
                              {planetName(lang, sub.lord)}
                            </strong>
                            <span className={styles.muted}>{range(sub)}</span>
                            {currentMark(sub)}
                          </button>
                          {shown === subIndex && (
                            <ul className={styles.leafList}>
                              {lived(sub.children!).map(leaf => (
                                <li key={leaf.lord} data-current={isNow(leaf)}>
                                  <span>{planetName(lang, leaf.lord)}</span>
                                  <span className={styles.muted}>{range(leaf)}</span>
                                  {currentMark(leaf)}
                                </li>
                              ))}
                            </ul>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            )
          )}
        </ul>
      </Card>
    </Stack>
  );
};

const sadeSatiText = {
  none: 'Not running',
  rising: 'First phase',
  peak: 'Peak phase',
  setting: 'Last phase',
};

type EventFilter = 'all' | 'ingress' | 'station';

export const Transits = () => {
  const { chart, profile, lang, today } = useKundli();
  const [date, setDate] = useState(() => clampDate(today));
  const [filter, setFilter] = useState<EventFilter>('all');
  const rows = transitsOn(chart, date);
  const moon = planetOf(chart, 'Moon');
  const saturn = rows.find(row => row.id === 'Saturn')!;
  const jupiter = rows.find(row => row.id === 'Jupiter')!;
  const phase = sadeSati(saturn.sign, moon.sign);
  const until = addDays(date, 365);
  const events = TRANSIT_EVENTS.filter(
    ([when, , type]) =>
      when >= date &&
      when <= until &&
      (filter === 'all' || (type === 'ingress') === (filter === 'ingress'))
  );

  return (
    <Stack>
      <PageHeader
        title={label(lang, 'transits')}
        description={`Where the planets are on ${longDate(date)}, read against ${profile.name}’s chart.`}
        actions={
          <>
            <div className={styles.picker}>
              <Field label="Date">
                <input
                  type="date"
                  min={FIRST_DATE}
                  max={LAST_DATE}
                  value={date}
                  onChange={event =>
                    event.target.value && setDate(clampDate(event.target.value))
                  }
                />
              </Field>
            </div>
            <ProfilePicker />
          </>
        }
      />
      <SampleNotice />

      <Grid min={200}>
        <Stat
          icon="clock"
          label="Sade Sati"
          value={sadeSatiText[phase]}
          hint={`Saturn is ${saturn.fromMoon} from the Moon`}
        />
        <Stat
          icon="star"
          label="Jupiter transit"
          value={signName(lang, jupiter.sign)}
          hint={`House ${jupiter.fromLagna} from the lagna`}
        />
        <Stat
          icon="check"
          label="Favourable transits"
          value={`${rows.filter(row => row.favourable).length} of ${rows.length}`}
          hint="Counted from the Moon"
        />
      </Grid>

      <Card title={label(lang, 'sky')} data-tour="sky">
        <DataTable
          label="Transit positions"
          rows={rows}
          rowKey={row => row.id}
          columns={[
            {
              id: 'planet',
              header: label(lang, 'planet'),
              cell: row => <strong>{planetName(lang, row.id)}</strong>,
            },
            {
              id: 'sign',
              header: label(lang, 'sign'),
              cell: row =>
                `${signName(lang, row.sign)} ${degreeText(row.degree)}${row.retrograde ? ', retrograde' : ''}`,
            },
            { id: 'lagna', header: 'From lagna', cell: row => row.fromLagna },
            { id: 'moon', header: 'From Moon', cell: row => row.fromMoon },
            {
              id: 'effect',
              header: 'Effect',
              cell: row => (
                <div className={styles.effect}>
                  <Badge tone={row.favourable ? 'good' : 'warn'}>
                    {row.favourable ? 'Favourable' : 'Testing'}
                  </Badge>
                  <span className={styles.muted}>
                    {TRANSIT_TONE[row.id][row.favourable ? 'good' : 'bad'][lang]}
                  </span>
                </div>
              ),
            },
          ]}
        />
      </Card>

      <Card title={label(lang, 'upcoming')} description="The 12 months after that date">
        <Segmented
          label="Kind of movement"
          value={filter}
          onChange={setFilter}
          items={[
            { id: 'all', label: 'All' },
            { id: 'ingress', label: 'Sign changes' },
            { id: 'station', label: 'Retrograde and direct' },
          ]}
        />
        {events.length ? (
          <ul className={classes(styles.events)}>
            {events.map(([when, planet, type, sign]) => (
              <li key={`${when}-${planet}-${type}`}>
                <span className={styles.muted}>{longDate(when)}</span>
                <span>
                  <Row>
                    <strong>{planetName(lang, planet as PlanetId)}</strong>
                    {type === 'ingress'
                      ? `enters ${signName(lang, sign)}`
                      : `turns ${type}`}
                  </Row>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="No movements in this window. The demo’s data ends in 2030." />
        )}
      </Card>
    </Stack>
  );
};
