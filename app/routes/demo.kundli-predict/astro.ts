// Pure chart, calendar and transit logic over the generated data.
import { activeDashas, buildVimshottari, SIGN_LORDS } from './dasha';
import {
  CALENDAR_DAYS,
  CALENDAR_START,
  FESTIVALS,
  SAMPLE_CHARTS,
  TRANSIT_LONGITUDES,
} from './generated';
import { KARANA_FIXED, KARANA_MOVABLE, TARABALA9 } from './names';
import type { PlanetId, SampleChart } from './types';

export { SIGN_LORDS };

export const PLANET_IDS: readonly PlanetId[] = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
  'Rahu',
  'Ketu',
];

const mod = (value: number, by: number) => ((value % by) + by) % by;

/** Whole-sign house (1–12) of a sign seen from the lagna or Moon sign. */
export const houseOfSign = (fromSign: number, sign: number) =>
  mod(sign - fromSign, 12) + 1;

export const signOfHouse = (fromSign: number, house: number) =>
  mod(fromSign + house - 1, 12);

export const lordOfHouse = (fromSign: number, house: number) =>
  SIGN_LORDS[signOfHouse(fromSign, house)]!;

export const chartById = (id: string): SampleChart =>
  SAMPLE_CHARTS.find(chart => chart.id === id) ?? SAMPLE_CHARTS[0]!;

export const planetOf = (chart: SampleChart, id: PlanetId) =>
  chart.planets.find(planet => planet.id === id)!;

export const degreeText = (degree: number) => {
  const whole = Math.floor(degree);
  const minutes = Math.floor((degree - whole) * 60);
  return `${whole}°${String(minutes).padStart(2, '0')}′`;
};

/** Calendar date in India of a UTC instant. */
export const isoDate = (ms: number) =>
  new Date(ms + 330 * 60_000).toISOString().slice(0, 10);

/** Noon UTC, so "which dasha is running" does not depend on the clock. */
export const noonMs = (date: string) => Date.parse(`${date}T12:00:00Z`);

export const dashaTimeline = (chart: SampleChart) =>
  buildVimshottari(chart.moonLongitude, chart.birthUtcMs, 3);

export const runningDashas = (chart: SampleChart, date: string) =>
  activeDashas(dashaTimeline(chart), noonMs(date));

export interface Day {
  date: string;
  tithi: number;
  nakshatra: number;
  moonSign: number;
  yoga: number;
  karana: number;
  /** Minutes after local midnight */
  sunrise: number;
  sunset: number;
  lunarMonth: number;
  adhika: boolean;
  elongation: number;
  coveredTithis: number[];
  festivals: { en: string; hi: string }[];
  sankrantiSign?: number;
}

const rows = CALENDAR_DAYS.split(';');
const startMs = Date.parse(`${CALENDAR_START}T00:00:00Z`);
const numbers = (list: string) => (list ? list.split('.').map(Number) : []);

export const FIRST_DATE: string = CALENDAR_START;
export const LAST_DATE = new Date(startMs + (rows.length - 1) * 86_400_000)
  .toISOString()
  .slice(0, 10);

/** Keeps any date inside the range the demo holds data for. */
export const clampDate = (date: string) =>
  date < FIRST_DATE ? FIRST_DATE : date > LAST_DATE ? LAST_DATE : date;

const dayIndex = (date: string) =>
  Math.round((Date.parse(`${clampDate(date)}T00:00:00Z`) - startMs) / 86_400_000);

export function dayAt(date: string): Day {
  const fields = rows[dayIndex(date)]!.split(',');
  const at = (index: number) => Number(fields[index]);

  return {
    date: clampDate(date),
    tithi: at(0),
    nakshatra: at(1),
    moonSign: at(2),
    yoga: at(3),
    karana: at(4),
    sunrise: at(5),
    sunset: at(6),
    lunarMonth: at(7),
    adhika: at(8) === 1,
    elongation: at(9),
    coveredTithis: numbers(fields[10]!),
    festivals: numbers(fields[11]!).map(index => FESTIVALS[index]!),
    sankrantiSign: fields[12] ? at(12) : undefined,
  };
}

export const karanaName = (index: number): string => {
  if (index === 0) return KARANA_FIXED.first;
  if (index >= 57) return KARANA_FIXED.others[index - 57]!;
  return KARANA_MOVABLE[(index - 1) % 7]!;
};

export const clockText = (minutes: number) => {
  const whole = Math.round(minutes);
  return `${String(Math.floor(whole / 60)).padStart(2, '0')}:${String(whole % 60).padStart(2, '0')}`;
};

// Day parts (1–8 of daylight) per weekday, Sunday first.
const RAHU_PART = [8, 2, 7, 5, 6, 4, 3];
const YAMAGANDA_PART = [5, 4, 3, 2, 1, 7, 6];
const GULIKA_PART = [7, 6, 5, 4, 3, 2, 1];

export const weekdayOf = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();

export function dayTimings(day: Day) {
  const span = day.sunset - day.sunrise;
  const weekday = weekdayOf(day.date);
  const window = (from: number, to: number) => `${clockText(from)} to ${clockText(to)}`;
  const part = (parts: number[]) => {
    const index = parts[weekday]!;
    return window(
      day.sunrise + ((index - 1) * span) / 8,
      day.sunrise + (index * span) / 8
    );
  };
  const middle = day.sunrise + span / 2;

  return {
    rahuKaal: part(RAHU_PART),
    yamaganda: part(YAMAGANDA_PART),
    gulika: part(GULIKA_PART),
    // Abhijit is avoided on Wednesdays.
    abhijit: weekday === 3 ? null : window(middle - span / 30, middle + span / 30),
  };
}

export type Quality = 'favourable' | 'mixed' | 'caution';

/** Tarabala and Chandra bala of a day for one chart. */
export function personalDay(chart: SampleChart, day: Day) {
  const moon = planetOf(chart, 'Moon');
  const taraIndex = mod(day.nakshatra - moon.nakshatra, 27) % 9;
  const taraGood = TARABALA9[taraIndex]!.good;
  const chandraHouse = houseOfSign(moon.sign, day.moonSign);
  const chandraGood = [1, 3, 6, 7, 10, 11].includes(chandraHouse);
  const score =
    (taraGood === true ? 1 : taraGood === null ? 0.5 : 0) + Number(chandraGood);
  const quality: Quality =
    score >= 1.5 ? 'favourable' : score >= 1 ? 'mixed' : 'caution';

  return { taraIndex, chandraHouse, chandraGood, quality };
}

const FAVOURABLE_FROM_MOON: Record<PlanetId, number[]> = {
  Sun: [3, 6, 10, 11],
  Moon: [1, 3, 6, 7, 10, 11],
  Mars: [3, 6, 11],
  Mercury: [2, 4, 6, 8, 10, 11],
  Jupiter: [2, 5, 7, 9, 11],
  Venus: [1, 2, 3, 4, 5, 8, 9, 11, 12],
  Saturn: [3, 6, 11],
  Rahu: [3, 6, 11],
  Ketu: [3, 6, 11],
};

const longitudes: Record<string, number[]> = Object.fromEntries(
  Object.entries(TRANSIT_LONGITUDES).map(([id, list]) => [
    id,
    String(list)
      .split(' ')
      .map(value => Number(value) / 100),
  ])
);

export function transitsOn(chart: SampleChart, date: string) {
  const index = dayIndex(date);
  const moonSign = planetOf(chart, 'Moon').sign;

  return PLANET_IDS.map(id => {
    // Ketu is always opposite Rahu.
    const series = longitudes[id === 'Ketu' ? 'Rahu' : id]!;
    const offset = id === 'Ketu' ? 180 : 0;
    const longitudeAt = (i: number) => mod((series[i] ?? series[index]!) + offset, 360);
    const longitude = longitudeAt(index);
    const speed = mod(longitudeAt(index + 1) - longitudeAt(index - 1) + 180, 360) - 180;
    const sign = Math.floor(longitude / 30);
    const fromMoon = houseOfSign(moonSign, sign);

    return {
      id,
      sign,
      degree: longitude % 30,
      retrograde: id === 'Rahu' || id === 'Ketu' || speed < 0,
      fromLagna: houseOfSign(chart.lagna.sign, sign),
      fromMoon,
      favourable: FAVOURABLE_FROM_MOON[id].includes(fromMoon),
    };
  });
}

export type SadeSati = 'none' | 'rising' | 'peak' | 'setting';

export function sadeSati(saturnSign: number, moonSign: number): SadeSati {
  const house = houseOfSign(moonSign, saturnSign);
  return house === 12
    ? 'rising'
    : house === 1
      ? 'peak'
      : house === 2
        ? 'setting'
        : 'none';
}
