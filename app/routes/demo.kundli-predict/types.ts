export type Lang = 'en' | 'hi';

export interface Bi {
  readonly en: string;
  readonly hi: string;
}

export type PlanetId =
  | 'Sun'
  | 'Moon'
  | 'Mars'
  | 'Mercury'
  | 'Jupiter'
  | 'Venus'
  | 'Saturn'
  | 'Rahu'
  | 'Ketu';

export type Dignity =
  | 'exalted'
  | 'moolatrikona'
  | 'own'
  | 'friend'
  | 'neutral'
  | 'enemy'
  | 'debilitated';

export interface ChartPlanet {
  id: PlanetId;
  /** 0–11, Aries = 0 */
  sign: number;
  degree: number;
  nakshatra: number;
  pada: number;
  house: number;
  dignity: Dignity;
  retrograde: boolean;
  combust: boolean;
  reading: Bi;
}

export interface ChartYoga {
  key: string;
  kind: 'yoga' | 'dosha';
  detail: string;
  strength: number;
  cancelledBy: string[];
  name: Bi;
  meaning: Bi;
}

export interface SampleChart {
  id: string;
  name: string;
  gender: string;
  /** Local birth date-time, `YYYY-MM-DDTHH:mm` */
  birth: string;
  place: string;
  birthUtcMs: number;
  lagna: { sign: number; degree: number; nakshatra: number; pada: number };
  moonLongitude: number;
  planets: ChartPlanet[];
  /** D9 sign of each planet and of the lagna */
  navamsa: Record<string, number>;
  yogas: ChartYoga[];
}

export interface DashaPeriod {
  lord: PlanetId;
  /** UTC ms */
  start: number;
  end: number;
  children?: DashaPeriod[];
}

/** date, planet, kind, sign entered (-1 for stations) */
export type TransitEventRow = readonly [string, string, string, number];

export interface Profile {
  id: string;
  name: string;
  gender: 'male' | 'female' | 'other';
  birth: string;
  place: string;
  chartId: string;
  /** True when the chart shown belongs to a sample person, not to these details. */
  borrowed: boolean;
}
