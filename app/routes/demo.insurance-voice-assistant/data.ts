import { addDays } from '~/utils/demo';

/** The demo clock. Fixed, so "a time that has passed" means the same on server and client. */
export const NOW_MINUTES = 11 * 60;

export const AGENT = 'Anita Rao';

export type Goal = 'life' | 'savings' | 'child' | 'retirement';

export const goalNames: Record<Goal, string> = {
  life: 'Life cover',
  savings: 'Savings',
  child: 'Child’s future',
  retirement: 'Retirement',
};

export interface Plan {
  id: string;
  name: string;
  goal: Goal;
  minAge: number;
  maxAge: number;
  premium: number;
  cover: number;
  term: string;
  summary: string;
  guaranteed: string;
  notGuaranteed: string;
  talk: readonly string[];
  askFirst: string;
  source: string;
}

/** Invented plans of an invented insurer. No figure here comes from a real product. */
export const plans: readonly Plan[] = [
  {
    id: 'term',
    name: 'Meadow Term Shield',
    goal: 'life',
    minAge: 18,
    maxAge: 55,
    premium: 7200,
    cover: 5000000,
    term: '10 to 35 years',
    summary:
      'Pure life cover. The family gets the sum assured if the insured person dies during the term. Nothing is paid back at the end.',
    guaranteed: 'The sum assured on death during the term, while premiums are paid.',
    notGuaranteed: 'There is no maturity amount and no bonus.',
    talk: [
      'Ask who depends on their income, and for how long.',
      'Explain that the premium buys cover only, not savings.',
      'Say plainly that nothing comes back if they outlive the term.',
    ],
    askFirst: 'If your income stopped, who would need it, and for how many years?',
    source: 'Meadow Term Shield sample brochure, page 2',
  },
  {
    id: 'first',
    name: 'Meadow First Cover',
    goal: 'life',
    minAge: 18,
    maxAge: 35,
    premium: 4800,
    cover: 2500000,
    term: '10 to 20 years',
    summary:
      'A smaller term cover for people buying their first policy, with a lower premium and a shorter term.',
    guaranteed: 'The sum assured on death during the term, while premiums are paid.',
    notGuaranteed: 'There is no maturity amount and no bonus.',
    talk: [
      'Use it when the budget is tight and some cover is better than none.',
      'Mention that a larger cover can be looked at when income grows.',
    ],
    askFirst: 'What premium would be comfortable every year, not only this year?',
    source: 'Meadow First Cover sample brochure, page 1',
  },
  {
    id: 'saver',
    name: 'Meadow Steady Saver',
    goal: 'savings',
    minAge: 18,
    maxAge: 50,
    premium: 24000,
    cover: 300000,
    term: '12 to 20 years',
    summary:
      'Life cover with savings. A sum is paid at the end of the term, or to the family on death during it.',
    guaranteed: 'The basic sum assured at maturity, if every premium is paid.',
    notGuaranteed: 'Any bonus. It depends on the insurer and is not promised.',
    talk: [
      'Keep the guaranteed sum and any bonus apart when you explain it.',
      'Explain what happens if premiums stop early.',
    ],
    askFirst: 'What are you saving for, and when will you need the money?',
    source: 'Meadow Steady Saver sample brochure, page 3',
  },
  {
    id: 'child',
    name: 'Meadow Young Scholar',
    goal: 'child',
    minAge: 21,
    maxAge: 45,
    premium: 18000,
    cover: 1000000,
    term: '10 to 21 years',
    summary:
      'Savings for a child’s education with cover on the parent. Later premiums are waived if the parent dies.',
    guaranteed: 'The sum assured, and the waiver of later premiums on the parent’s death.',
    notGuaranteed: 'Any bonus. It depends on the insurer and is not promised.',
    talk: [
      'Start from the year the child will need the money.',
      'Explain the premium waiver with one plain example.',
    ],
    askFirst: 'How old is your child, and when does college start?',
    source: 'Meadow Young Scholar sample brochure, page 2',
  },
  {
    id: 'pension',
    name: 'Meadow Later Years',
    goal: 'retirement',
    minAge: 30,
    maxAge: 65,
    premium: 36000,
    cover: 500000,
    term: '10 to 30 years',
    summary: 'Builds a retirement fund. At the chosen age it is used to buy a regular pension.',
    guaranteed: 'The minimum fund stated in the policy document.',
    notGuaranteed: 'The pension rate. It is fixed only on the day the pension starts.',
    talk: [
      'Ask what monthly income they want after work stops.',
      'Do not quote a pension amount; the rate is not known today.',
    ],
    askFirst: 'At what age would you like to stop working?',
    source: 'Meadow Later Years sample brochure, page 4',
  },
];

export const planById = (id: string) => plans.find(plan => plan.id === id);

export interface Client {
  id: string;
  name: string;
  /** Spellings the assistant recognises, in either script. */
  aliases: readonly string[];
  /** 'me' or the colleague the client belongs to. */
  owner: string;
  age?: number;
  goal?: Goal;
  city: string;
  health?: string;
  email: string;
  consent: boolean;
  policy?: { planId: string; premium: number; due: string };
  suggested?: string;
  notes: readonly { date: string; text: string }[];
}

export interface Task {
  id: string;
  clientId: string;
  title: string;
  kind: 'call' | 'meeting' | 'task';
  date: string;
  /** Minutes after midnight. */
  time: number;
  done: boolean;
}

export type Channel = 'Email' | 'Telegram';

export interface Send {
  id: string;
  clientId: string;
  planId: string;
  channel: Channel;
  date: string;
  time: number;
  status: 'sent' | 'scheduled' | 'cancelled';
}

export const sampleClients = (today: string): Client[] => [
  {
    id: 'meera',
    name: 'Meera Joshi',
    aliases: ['meera', 'मीरा'],
    owner: 'me',
    age: 34,
    goal: 'child',
    city: 'Jaipur',
    email: 'meera@example.com',
    consent: true,
    policy: { planId: 'child', premium: 18000, due: addDays(today, 6) },
    notes: [{ date: addDays(today, -12), text: 'Daughter is 4. Wants to plan for college.' }],
  },
  {
    id: 'rohan',
    name: 'Rohan Das',
    aliases: ['rohan', 'रोहन'],
    owner: 'me',
    age: 45,
    goal: 'retirement',
    city: 'Jaipur',
    health: 'diabetes, told by the client',
    email: 'rohan@example.com',
    consent: true,
    policy: { planId: 'pension', premium: 36000, due: addDays(today, 20) },
    notes: [{ date: addDays(today, -5), text: 'Prefers to meet after office hours.' }],
  },
  {
    id: 'farhan',
    name: 'Farhan Ali',
    aliases: ['farhan', 'फ़रहान', 'फरहान'],
    owner: 'me',
    age: 29,
    goal: 'life',
    city: 'Ajmer',
    email: 'farhan@example.com',
    consent: false,
    notes: [{ date: addDays(today, -3), text: 'Asked for time to think about term cover.' }],
  },
  {
    id: 'sunita',
    name: 'Sunita Nair',
    aliases: ['sunita', 'सुनीता'],
    owner: 'me',
    age: 38,
    goal: 'savings',
    city: 'Jaipur',
    email: 'sunita@example.com',
    consent: true,
    policy: { planId: 'saver', premium: 24000, due: addDays(today, 34) },
    notes: [],
  },
  {
    id: 'devraj',
    name: 'Devraj Sethi',
    aliases: ['devraj', 'देवराज'],
    owner: 'Neel Menon',
    city: 'Jaipur',
    email: 'devraj@example.com',
    consent: false,
    notes: [],
  },
];

export const sampleTasks = (today: string): Task[] => [
  { id: 't1', clientId: 'meera', title: 'Call Meera about the premium date', kind: 'call', date: today, time: 15 * 60, done: false },
  { id: 't2', clientId: 'rohan', title: 'Meet Rohan to review his pension plan', kind: 'meeting', date: today, time: 17 * 60 + 30, done: false },
  { id: 't3', clientId: 'farhan', title: 'Take the term cover papers to Farhan', kind: 'task', date: addDays(today, 1), time: 12 * 60, done: false },
];

export const sampleSends = (today: string): Send[] => [
  { id: 's1', clientId: 'rohan', planId: 'pension', channel: 'Telegram', date: addDays(today, 1), time: 10 * 60, status: 'scheduled' },
  { id: 's2', clientId: 'meera', planId: 'child', channel: 'Email', date: addDays(today, -1), time: 16 * 60, status: 'sent' },
];
