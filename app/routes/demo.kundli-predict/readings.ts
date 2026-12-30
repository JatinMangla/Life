// Template readings for the demo. Every sentence about the chart is filled from
// the selected profile's computed placements; nothing here is a language model.
import {
  degreeText,
  isoDate,
  lordOfHouse,
  planetOf,
  runningDashas,
  signOfHouse,
  transitsOn,
} from './astro';
import { planetName, signName } from './i18n';
import { DASHA_THEMES, HOUSE_DOMAINS } from './names';
import type { Dignity, Lang, PlanetId, SampleChart } from './types';

export interface Topic {
  id: string;
  name: string;
  match: RegExp;
  houses: number[];
  karakas: PlanetId[];
}

export const TOPICS: readonly Topic[] = [
  {
    id: 'career',
    name: 'career',
    match: /job|career|promot|work|business|boss|interview/i,
    houses: [10, 6],
    karakas: ['Saturn', 'Sun', 'Mercury'],
  },
  {
    id: 'marriage',
    name: 'marriage',
    match: /marri|marry|partner|love|relationship|spouse|wedding/i,
    houses: [7],
    karakas: ['Venus', 'Jupiter'],
  },
  {
    id: 'money',
    name: 'money',
    match: /money|financ|wealth|income|salary|invest|saving/i,
    houses: [2, 11],
    karakas: ['Jupiter', 'Venus'],
  },
  {
    id: 'health',
    name: 'health',
    match: /health|illness|stress|sleep|fitness/i,
    houses: [1, 6],
    karakas: ['Sun', 'Moon'],
  },
  {
    id: 'travel',
    name: 'travel and living abroad',
    match: /travel|abroad|foreign|settle|visa|move/i,
    houses: [12, 9],
    karakas: ['Rahu', 'Moon'],
  },
  {
    id: 'study',
    name: 'study',
    match: /stud|exam|educat|learn|college|degree/i,
    houses: [5, 4],
    karakas: ['Mercury', 'Jupiter'],
  },
  {
    id: 'dasha',
    name: 'your current dasha',
    match: /dasha|period|phase|now|current|year/i,
    houses: [],
    karakas: [],
  },
];

export const SUGGESTIONS = [
  'When will I get a job change or promotion?',
  'When is marriage indicated, and what kind of partner?',
  'How will my finances be over the next two years?',
  'What health areas should I be careful about?',
  'Is there foreign travel or settlement in my chart?',
  'What does my current dasha bring?',
];

const monthYear = (ms: number) =>
  new Intl.DateTimeFormat('en-GB', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${isoDate(ms)}T00:00:00Z`));

const standing: Record<Dignity, string> = {
  exalted: 'where it is exalted',
  moolatrikona: 'its moolatrikona sign',
  own: 'its own sign',
  friend: 'a friendly sign',
  neutral: 'a neutral sign',
  enemy: 'an unfriendly sign',
  debilitated: 'where it is debilitated and needs effort',
};

const general: Topic = {
  id: 'general',
  name: 'your chart as a whole',
  match: /./,
  houses: [1],
  karakas: ['Moon'],
};

export function compose(
  chart: SampleChart,
  question: string,
  today: string,
  lang: Lang,
  previousTopic?: string
): { topic: string; answer: string[] } {
  const found = TOPICS.find(topic => topic.match.test(question));
  // A question with no subject of its own is read as a follow-up.
  const followed = found ? undefined : TOPICS.find(t => t.id === previousTopic);
  const topic = found ?? followed ?? general;
  const planet = (id: PlanetId) => planetName(lang, id);
  const place = (id: PlanetId) => {
    const p = planetOf(chart, id);
    return `${planet(id)} at ${degreeText(p.degree)} ${signName(lang, p.sign)} in house ${p.house}`;
  };

  const chain = runningDashas(chart, today);
  const [md, ad, pd] = [chain[0]!, chain[1]!, chain[2]!];
  const answer: string[] = [];

  if (followed) {
    answer.push(`Taking this as a follow-up to your last question, on ${topic.name}.`);
  }

  for (const house of topic.houses) {
    const sign = signOfHouse(chart.lagna.sign, house);
    const lord = lordOfHouse(chart.lagna.sign, house);
    const occupants = chart.planets.filter(p => p.house === house);
    answer.push(
      `House ${house} (${HOUSE_DOMAINS[house - 1]!.en}) falls in ${signName(lang, sign)}. ` +
        `Its lord is ${place(lord)}, ${standing[planetOf(chart, lord).dignity]}. ` +
        (occupants.length
          ? `${occupants.map(p => planet(p.id)).join(' and ')} sit${occupants.length === 1 ? 's' : ''} in the house itself.`
          : 'No planet sits in the house, so the lord carries the result.')
    );
  }

  if (topic.karakas.length) {
    answer.push(`The natural significators here: ${topic.karakas.map(place).join('; ')}.`);
  }

  const lords = topic.houses.map(house => lordOfHouse(chart.lagna.sign, house));
  const linked = [md, ad].filter(
    period =>
      lords.includes(period.lord) ||
      topic.karakas.includes(period.lord) ||
      topic.houses.includes(planetOf(chart, period.lord).house)
  );
  answer.push(
    `You are running ${planet(md.lord)} mahadasha, ${planet(ad.lord)} antardasha and ${planet(pd.lord)} pratyantardasha. ` +
      (topic.houses.length === 0
        ? `The main theme is ${DASHA_THEMES[md.lord].en}. The sub-period adds ${DASHA_THEMES[ad.lord].en}.`
        : linked.length
          ? `${linked.map(p => planet(p.lord)).join(' and ')} connect${linked.length === 1 ? 's' : ''} to this subject, so the matter is active now.`
          : 'Neither period lord connects directly to this subject, so expect groundwork more than results for now.')
  );

  const sky = transitsOn(chart, today);
  const slow = sky.filter(row => row.id === 'Jupiter' || row.id === 'Saturn');
  answer.push(
    slow
      .map(
        row =>
          `${planet(row.id)} is transiting ${signName(lang, row.sign)}, house ${row.fromLagna} from your lagna and ${row.fromMoon} from your Moon (${row.favourable ? 'supportive' : 'testing'})`
      )
      .join('. ') + '.'
  );

  answer.push(
    `The ${planet(ad.lord)} antardasha runs until ${monthYear(ad.end)}; look again then. ` +
      'Treat this as reflection, not as medical, legal or financial advice.'
  );

  return { topic: topic.id, answer };
}
