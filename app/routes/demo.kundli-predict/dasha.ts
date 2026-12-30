// Vimshottari dasha ported from the real app's lib/astro/dasha.ts.
import type { DashaPeriod, PlanetId } from './types';

export const DASHA_YEARS: Record<PlanetId, number> = {
  Ketu: 7,
  Venus: 20,
  Sun: 6,
  Moon: 10,
  Mars: 7,
  Rahu: 18,
  Jupiter: 16,
  Saturn: 19,
  Mercury: 17,
};

export const DASHA_ORDER: PlanetId[] = [
  'Ketu', 'Venus', 'Sun', 'Moon', 'Mars', 'Rahu', 'Jupiter', 'Saturn', 'Mercury',
];

export const DASHA_YEAR_DAYS = 365.25;

export const SIGN_LORDS: PlanetId[] = [
  'Mars',    // Aries
  'Venus',   // Taurus
  'Mercury', // Gemini
  'Moon',    // Cancer
  'Sun',     // Leo
  'Mercury', // Virgo
  'Venus',   // Libra
  'Mars',    // Scorpio
  'Jupiter', // Sagittarius
  'Saturn',  // Capricorn
  'Saturn',  // Aquarius
  'Jupiter', // Pisces
];


const norm360 = (x: number) => ((x % 360) + 360) % 360;

export const NAKSHATRA_SPAN = 360 / 27; // 13°20′
export const PADA_SPAN = NAKSHATRA_SPAN / 4; // 3°20′

/** 0-based nakshatra index for a sidereal longitude */
export function nakshatraOf(siderealLon: number): number {
  return Math.floor(norm360(siderealLon) / NAKSHATRA_SPAN) % 27;
}

/** 1–4 pada for a sidereal longitude */
export function padaOf(siderealLon: number): number {
  return (Math.floor(norm360(siderealLon) / PADA_SPAN) % 4) + 1;
}


/** Fraction (0–1) of the nakshatra already traversed at this longitude */
export function nakshatraFraction(siderealLon: number): number {
  const pos = norm360(siderealLon) % NAKSHATRA_SPAN;
  return pos / NAKSHATRA_SPAN;
}

const DAY_MS = 86400 * 1000;
const YEAR_MS = DASHA_YEAR_DAYS * DAY_MS;

/**
 * Build the full Vimshottari timeline (mahadasha → antardasha → pratyantardasha).
 *
 * The first mahadasha begins notionally before birth: the fraction of the
 * Moon's nakshatra already traversed is the fraction of that dasha elapsed.
 * Periods are generated for the full 120-year cycle from that notional start.
 */
export function buildVimshottari(
  moonSiderealLon: number,
  birthUtcMs: number,
  levels: 1 | 2 | 3 = 3
): DashaPeriod[] {
  const nak = nakshatraOf(moonSiderealLon);
  const startLordIdx = nak % 9;
  const elapsedFrac = nakshatraFraction(moonSiderealLon);

  const firstLord = DASHA_ORDER[startLordIdx]!;
  const notionalStart =
    birthUtcMs - elapsedFrac * DASHA_YEARS[firstLord] * YEAR_MS;

  const periods: DashaPeriod[] = [];
  let cursor = notionalStart;
  for (let i = 0; i < 9; i++) {
    const lord = DASHA_ORDER[(startLordIdx + i) % 9]!;
    const span = DASHA_YEARS[lord] * YEAR_MS;
    const period: DashaPeriod = { lord, start: cursor, end: cursor + span };
    if (levels >= 2) {
      period.children = subdivide(period, levels - 1);
    }
    periods.push(period);
    cursor += span;
  }
  return periods;
}

/** Subdivide a period into its 9 sub-periods (proportional to dasha years) */
function subdivide(parent: DashaPeriod, remainingLevels: number): DashaPeriod[] {
  const span = parent.end - parent.start;
  const startIdx = DASHA_ORDER.indexOf(parent.lord);
  const children: DashaPeriod[] = [];
  let cursor = parent.start;
  for (let i = 0; i < 9; i++) {
    const lord = DASHA_ORDER[(startIdx + i) % 9]!;
    const childSpan = (span * DASHA_YEARS[lord]) / 120;
    const child: DashaPeriod = { lord, start: cursor, end: cursor + childSpan };
    if (remainingLevels >= 2) {
      child.children = subdivide(child, remainingLevels - 1);
    }
    children.push(child);
    cursor += childSpan;
  }
  return children;
}

/** The chain of active periods (MD, AD, PD) at a given instant */
export function activeDashas(
  timeline: DashaPeriod[],
  atMs: number
): DashaPeriod[] {
  const chain: DashaPeriod[] = [];
  let level: DashaPeriod[] | undefined = timeline;
  while (level) {
    const current: DashaPeriod | undefined = level.find(
      (p) => atMs >= p.start && atMs < p.end
    );
    if (!current) break;
    chain.push(current);
    level = current.children;
  }
  return chain;
}

