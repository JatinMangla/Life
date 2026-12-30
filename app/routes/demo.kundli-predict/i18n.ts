// Navigation, headings and the names of signs and planets are translated, which is
// what the demo promises. Readings and explanations stay in the language noted.
import { NAKSHATRA_NAMES, PLANET_NAMES, SIGN_NAMES, TITHI_NAMES } from './names';
import type { Lang, PlanetId } from './types';

const labels = {
  profiles: ['Profiles', 'प्रोफ़ाइल'],
  kundli: ['Kundli', 'कुंडली'],
  dasha: ['Dasha timeline', 'दशा'],
  transits: ['Transits', 'गोचर'],
  calendar: ['Calendar', 'पंचांग'],
  match: ['Matching', 'कुंडली मिलान'],
  ask: ['Ask', 'प्रश्न पूछें'],
  settings: ['Settings', 'सेटिंग्स'],
  saved: ['Saved profiles', 'सहेजी गई प्रोफ़ाइलें'],
  today: ['Today’s panchang', 'आज का पंचांग'],
  birthChart: ['Birth chart', 'जन्म कुंडली'],
  explanation: ['What this means', 'इसका अर्थ'],
  details: ['Chart details', 'कुंडली विवरण'],
  planets: ['Planets', 'ग्रह'],
  houses: ['Houses', 'भाव'],
  yogas: ['Yogas and doshas', 'योग और दोष'],
  running: ['Running now', 'वर्तमान दशा'],
  periods: ['Vimshottari periods', 'विंशोत्तरी दशाएँ'],
  sky: ['Planets on this date', 'इस दिन के ग्रह'],
  upcoming: ['Coming up', 'आगामी'],
  day: ['Day detail', 'दिन का विवरण'],
  choose: ['Choose two profiles', 'दो प्रोफ़ाइल चुनें'],
  score: ['Guna score', 'गुण मिलान'],
  kootas: ['The eight kootas', 'अष्टकूट'],
  checks: ['Further checks', 'अन्य जाँच'],
  conversation: ['Your question', 'आपका प्रश्न'],
  language: ['Language', 'भाषा'],
  chartStyle: ['Chart style', 'चार्ट शैली'],
  about: ['What this demo calculates', 'यह डेमो क्या गणना करता है'],
  lagna: ['Ascendant', 'लग्न'],
  moonSign: ['Moon sign', 'चंद्र राशि'],
  sunSign: ['Sun sign', 'सूर्य राशि'],
  birthStar: ['Birth star', 'जन्म नक्षत्र'],
  house: ['House', 'भाव'],
  sign: ['Sign', 'राशि'],
  planet: ['Planet', 'ग्रह'],
  profile: ['Profile', 'प्रोफ़ाइल'],
} as const;

export type LabelKey = keyof typeof labels;

export const label = (lang: Lang, key: LabelKey): string =>
  labels[key][lang === 'hi' ? 1 : 0];

export const signName = (lang: Lang, sign: number): string => SIGN_NAMES[sign]![lang];

export const planetName = (lang: Lang, id: PlanetId): string => PLANET_NAMES[id][lang];

export const nakshatraName = (lang: Lang, index: number): string =>
  NAKSHATRA_NAMES[index]![lang];

export function tithiName(lang: Lang, tithi: number): string {
  const index = tithi === 29 ? 15 : tithi === 14 ? 14 : tithi % 15;
  return TITHI_NAMES[index]![lang];
}

export const pakshaName = (tithi: number) => (tithi < 15 ? 'Shukla' : 'Krishna');
