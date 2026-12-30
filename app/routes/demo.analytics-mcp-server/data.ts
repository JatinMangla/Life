// Everything here is invented for the demo: company, people, projects and figures.
import { addDays } from '~/utils/demo';

export const company = 'Juniper and Vale Studio';
export const timezone = 'Europe/London';
export const orgId = 'juniper';

export interface Person {
  id: string;
  name: string;
  role: string;
  team: 'Leadership' | 'Web' | 'Brand';
  email: string;
}

const person = (id: string, name: string, role: string, team: Person['team']): Person => ({
  id,
  name,
  role,
  team,
  email: `${id}@example.com`,
});

export const people: readonly Person[] = [
  person('maren', 'Maren Holt', 'Studio manager', 'Leadership'),
  person('ines', 'Ines Duarte', 'Web team lead', 'Web'),
  person('tobias', 'Tobias Renner', 'Developer', 'Web'),
  person('priya', 'Priya Raman', 'Developer', 'Web'),
  person('owen', 'Owen Blakely', 'QA analyst', 'Web'),
  person('sofia', 'Sofia Lindqvist', 'Brand team lead', 'Brand'),
  person('kwame', 'Kwame Boateng', 'Designer', 'Brand'),
  person('hana', 'Hana Mori', 'Illustrator', 'Brand'),
  person('luca', 'Luca Ferrante', 'Copywriter', 'Brand'),
  person('nadia', 'Nadia Karim', 'Account manager', 'Brand'),
];

/** The person the visitor is signed in as. */
export const signedIn = 'maren';
/** A second caller with a narrower view, for the cache rail. */
export const teamLead = 'ines';

/** The API decides who a caller may see; the server only passes the token on. */
export const visibleTo = (callerId: string): readonly Person[] =>
  callerId === signedIn ? people : people.filter(item => item.team === 'Web');

export const projectsByTeam: Record<Person['team'], readonly string[]> = {
  Leadership: ['Studio planning', 'Tidewater booking app', 'Orchard Clinic rebrand'],
  Web: ['Tidewater booking app', 'Harbour Bakery site', 'Studio tooling'],
  Brand: ['Orchard Clinic rebrand', 'Harbour Bakery packaging', 'Fernhill annual report'],
};

export const tasks = [
  'Client review',
  'Build and fixes',
  'Design drafts',
  'Planning',
  'Testing',
  'Write-up',
] as const;

export const apps = ['Code editor', 'Design tool', 'Browser', 'Team chat', 'Spreadsheet'] as const;
export type AppName = (typeof apps)[number];

/** Small stable hash, so figures look varied but never change between renders. */
export const seeded = (key: string, min: number, max: number) => {
  let value = 2166136261;

  for (let index = 0; index < key.length; index += 1) {
    value = Math.imul(value ^ key.charCodeAt(index), 16777619);
  }

  value = Math.imul(value ^ (value >>> 13), 1274126177);
  value ^= value >>> 16;

  return min + ((value >>> 0) % (max - min + 1));
};

export interface Claim {
  id: string;
  personId: string;
  date: string;
  minutes: number;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
}

export const seedClaims = (today: string): Claim[] => {
  const claim = (
    id: string,
    personId: string,
    daysAgo: number,
    minutes: number,
    reason: string,
    status: Claim['status']
  ): Claim => ({ id, personId, date: addDays(today, -daysAgo), minutes, reason, status });

  return [
    claim('CL-101', 'tobias', 1, 90, 'Release call ran past the end of the day', 'pending'),
    claim('CL-102', 'hana', 2, 120, 'Sketching on paper, tracker was off', 'pending'),
    claim('CL-103', 'nadia', 3, 60, 'Client visit away from the desk', 'pending'),
    claim('CL-104', 'owen', 6, 45, 'Device testing on a phone', 'approved'),
    claim('CL-105', 'luca', 8, 180, 'Offline interview notes', 'rejected'),
  ];
};
