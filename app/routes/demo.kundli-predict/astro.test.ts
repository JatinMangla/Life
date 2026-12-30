import { describe, expect, it } from 'vitest';
import {
  chartById,
  dashaTimeline,
  dayAt,
  dayTimings,
  houseOfSign,
  isoDate,
  personalDay,
  PLANET_IDS,
  runningDashas,
  sadeSati,
  signOfHouse,
  transitsOn,
} from './astro';
import { DASHA_YEAR_DAYS, DASHA_YEARS } from './dasha';
import { SAMPLE_CHARTS } from './generated';
import { matchKundlis } from './matching';
import { compose } from './readings';

const YEAR_MS = DASHA_YEAR_DAYS * 86_400_000;

describe('houses', () => {
  it('counts whole-sign houses from the lagna', () => {
    expect(houseOfSign(10, 10)).toBe(1);
    expect(houseOfSign(10, 9)).toBe(12);
    expect(signOfHouse(10, 4)).toBe(1);
  });

  it('agrees with the engine for every sample planet', () => {
    for (const chart of SAMPLE_CHARTS) {
      for (const planet of chart.planets) {
        expect(houseOfSign(chart.lagna.sign, planet.sign)).toBe(planet.house);
        expect(signOfHouse(chart.lagna.sign, planet.house)).toBe(planet.sign);
      }
    }
  });
});

describe('dasha', () => {
  it('totals 120 years', () => {
    expect(Object.values(DASHA_YEARS).reduce((a, b) => a + b)).toBe(120);

    const timeline = dashaTimeline(chartById('aarav'));
    expect((timeline.at(-1)!.end - timeline[0]!.start) / YEAR_MS).toBeCloseTo(120, 6);
    expect(timeline[0]!.children!.at(-1)!.end).toBeCloseTo(timeline[0]!.end, -2);
  });

  it('matches the periods the real engine reports', () => {
    const running = runningDashas(chartById('aarav'), '2026-12-30');
    expect(running.map(period => period.lord)).toEqual(['Jupiter', 'Rahu', 'Ketu']);
    expect(isoDate(running[0]!.end)).toBe('2027-12-05');
  });
});

describe('matching', () => {
  it('has koota maximums that sum to 36', () => {
    const result = matchKundlis(chartById('aarav'), chartById('ishita'));
    expect(result.kootas).toHaveLength(8);
    expect(result.kootas.reduce((sum, koota) => sum + koota.max, 0)).toBe(36);
  });

  it('matches the scores the real engine reports', () => {
    const score = (a: string, b: string) =>
      matchKundlis(chartById(a), chartById(b)).total;
    expect(score('aarav', 'ishita')).toBe(18);
    expect(score('aarav', 'kabir')).toBe(24.5);
    expect(score('kabir', 'ishita')).toBe(34.5);
  });
});

describe('calendar and transits', () => {
  it('reads a panchang day', () => {
    const diwali = dayAt('2026-11-08');
    expect(diwali.festivals.map(f => f.en)).toContain('Diwali (Lakshmi Puja)');
    expect(personalDay(chartById('aarav'), diwali).taraIndex).toBeLessThan(9);
    expect(dayTimings(diwali).rahuKaal).toMatch(/^\d\d:\d\d to \d\d:\d\d$/);
  });

  it('keeps Ketu opposite Rahu and Sade Sati by Moon sign', () => {
    const rows = transitsOn(chartById('aarav'), '2026-12-30');
    const sign = (id: string) => rows.find(row => row.id === id)!.sign;
    expect(rows).toHaveLength(PLANET_IDS.length);
    expect((sign('Rahu') + 6) % 12).toBe(sign('Ketu'));
    expect(sadeSati(11, 10)).toBe('setting');
    expect(sadeSati(9, 10)).toBe('rising');
    expect(sadeSati(3, 10)).toBe('none');
  });
});

describe('simulated readings', () => {
  it('cites the placements of the chosen chart and follows up', () => {
    const chart = chartById('aarav');
    const first = compose(chart, 'Will I get a promotion?', '2026-12-30', 'en');
    expect(first.topic).toBe('career');
    expect(first.answer[0]).toContain('falls in Scorpio');
    expect(first.answer.join(' ')).toContain('Jupiter mahadasha');

    const next = compose(chart, 'And after that?', '2026-12-30', 'en', first.topic);
    expect(next.topic).toBe('career');
    expect(next.answer[0]).toContain('follow-up');
  });
});
