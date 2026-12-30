import { useState } from 'react';
import {
  Badge,
  Card,
  DemoButton,
  PageHeader,
  Row,
  Stack,
} from '~/components/demo';
import { formatDate } from '~/utils/demo';
import {
  clampDate,
  clockText,
  dayAt,
  dayTimings,
  FIRST_DATE,
  karanaName,
  LAST_DATE,
  personalDay,
  weekdayOf,
} from './astro';
import type { Day, Quality } from './astro';
import { MoonPhase } from './charts';
import { label, nakshatraName, pakshaName, signName, tithiName } from './i18n';
import { LUNAR_MONTHS, TARA_GUIDANCE, TARABALA9, VARA_NAMES, YOGA_NAMES } from './names';
import { qualityText, qualityTone } from './profiles';
import { longDate, ProfilePicker, SampleNotice, useKundli } from './shared';
import type { Lang } from './types';
import styles from './kundli.module.css';

const mark: Record<Quality, string> = { favourable: '●', mixed: '◐', caution: '○' };

const special = (day: Day, lang: Lang) => {
  if (day.festivals[0]) return day.festivals[0][lang];
  if (day.coveredTithis.includes(14)) return tithiName(lang, 14);
  if (day.coveredTithis.includes(29)) return tithiName(lang, 29);
  if (day.coveredTithis.some(t => t % 15 === 10)) return tithiName(lang, 10);
  return '';
};

const shiftMonth = (month: string, by: number) => {
  const value = new Date(`${month}-01T00:00:00Z`);
  value.setUTCMonth(value.getUTCMonth() + by);
  return value.toISOString().slice(0, 7);
};

const monthDates = (month: string) => {
  const count = new Date(
    Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)), 0)
  ).getUTCDate();

  return Array.from(
    { length: count },
    (_, index) => `${month}-${String(index + 1).padStart(2, '0')}`
  );
};

const DayDetail = ({ day }: { day: Day }) => {
  const { chart, profile, lang } = useKundli();
  const timings = dayTimings(day);
  const personal = personalDay(chart, day);
  const guide = TARA_GUIDANCE[personal.taraIndex]!;
  const rows = [
    ['Tithi', `${pakshaName(day.tithi)} ${tithiName(lang, day.tithi)}`],
    ['Vara', VARA_NAMES[weekdayOf(day.date)]![lang]],
    ['Nakshatra', nakshatraName(lang, day.nakshatra)],
    ['Yoga', YOGA_NAMES[day.yoga]],
    ['Karana', karanaName(day.karana)],
    [label(lang, 'moonSign'), signName(lang, day.moonSign)],
    ['Sunrise', clockText(day.sunrise)],
    ['Sunset', clockText(day.sunset)],
    ['Rahu kaal', timings.rahuKaal],
    ['Yamaganda', timings.yamaganda],
    ['Gulika kaal', timings.gulika],
    ['Abhijit', timings.abhijit ?? 'Not used on Wednesdays'],
  ];

  return (
    <Card
      title={label(lang, 'day')}
      description={formatDate(day.date, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })}
      data-tour="day"
    >
      <div className={styles.explain} aria-live="polite">
        {day.festivals.length > 0 && (
          <Row>
            {day.festivals.map(festival => (
              <Badge key={festival.en} tone="accent" icon="star">
                {festival[lang]}
              </Badge>
            ))}
          </Row>
        )}
        <h3 className={styles.explainTitle}>For {profile.name}</h3>
        <Row>
          <Badge tone={qualityTone[personal.quality]}>
            {qualityText[personal.quality]}
          </Badge>
          <Badge>{TARABALA9[personal.taraIndex]!.name[lang]} tara</Badge>
          <Badge>Moon {personal.chandraHouse} from natal Moon</Badge>
        </Row>
        <p>{guide.note[lang]}</p>
        <p>
          <strong>Good for:</strong> {guide.do[lang]}
        </p>
        <p>
          <strong>Avoid:</strong> {guide.avoid[lang]}
        </p>
      </div>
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

export const Calendar = () => {
  const { chart, lang, today } = useKundli();
  const [selected, setSelected] = useState(() => clampDate(today));
  const month = selected.slice(0, 7);
  const days = monthDates(month).map(dayAt);
  const first = days[0]!;
  const middle = days[14]!;
  const current = dayAt(selected);
  const monthTitle = formatDate(first.date, { month: 'long', year: 'numeric' });

  const move = (by: number) => {
    const next = shiftMonth(month, by);
    setSelected(next === today.slice(0, 7) ? today : `${next}-01`);
  };

  return (
    <Stack>
      <PageHeader
        title={label(lang, 'calendar')}
        description="Tithi at New Delhi sunrise, festivals, and how each day sits with the selected chart."
        actions={<ProfilePicker />}
      />
      <SampleNotice />
      <div className={styles.split}>
        <Card
          title={monthTitle}
          description={`${middle.adhika ? 'Adhika ' : ''}${LUNAR_MONTHS[middle.lunarMonth]![lang]} month`}
          data-tour="month"
          actions={
            <Row>
              <DemoButton
                icon="back"
                aria-label="Previous month"
                disabled={month <= FIRST_DATE.slice(0, 7)}
                onClick={() => move(-1)}
              />
              <DemoButton onClick={() => setSelected(clampDate(today))}>Today</DemoButton>
              <DemoButton
                icon="arrow"
                aria-label="Next month"
                disabled={month >= LAST_DATE.slice(0, 7)}
                onClick={() => move(1)}
              />
            </Row>
          }
        >
          <div className={styles.week} aria-hidden="true">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(name => (
              <span key={name}>{name}</span>
            ))}
          </div>
          <div className={styles.month}>
            {days.map((day, index) => {
              const quality = personalDay(chart, day).quality;
              const event = special(day, lang);
              // Ekadashi, Purnima and Amavasya often are the tithi already shown.
              const note = event === tithiName(lang, day.tithi) ? '' : event;

              return (
                <button
                  key={day.date}
                  type="button"
                  className={styles.date}
                  style={
                    index === 0
                      ? { gridColumnStart: weekdayOf(day.date) + 1 }
                      : undefined
                  }
                  aria-pressed={day.date === selected}
                  aria-current={day.date === today ? 'date' : undefined}
                  onClick={() => setSelected(day.date)}
                >
                  <span className={styles.hidden}>
                    {longDate(day.date)}, {tithiName(lang, day.tithi)}
                    {note ? `, ${note}` : ''}, {qualityText[quality]}
                  </span>
                  <span className={styles.dateTop} aria-hidden="true">
                    <strong>{index + 1}</strong>
                    <span data-quality={quality}>{mark[quality]}</span>
                  </span>
                  <MoonPhase elongation={day.elongation} />
                  <span className={styles.tithi} aria-hidden="true">{tithiName(lang, day.tithi)}</span>
                  {note && (
                    <span className={styles.note} aria-hidden="true">
                      {note}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <p className={styles.muted}>
            ● favourable, ◐ mixed, ○ caution for the selected profile. A dot under a date
            means a festival or special tithi.
          </p>
        </Card>
        <DayDetail day={current} />
      </div>
    </Stack>
  );
};
