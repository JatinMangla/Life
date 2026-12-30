/** Fictional sample data. Invented people, numbers and places throughout. */

export const DEMO_PASSPHRASE = 'copper lantern quiet meadow';
export const SUGGESTED_PASSPHRASE = 'amber harbour slow kettle';
export const DEMO_RECOVERY_CODE = 'DEM0C-0DEXX-N0TRE-A1K3Y';

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const GB = 1024 ** 3;
export const MB = 1024 ** 2;

export const TAGS = ['finance', 'health', 'home', 'identity', 'travel'] as const;

export interface SampleDoc {
  filename: string;
  contentType: string;
  tags: string[];
  notes: string;
  /** Days before today. */
  age: number;
  content: string;
}

export const SAMPLE_DOCS: readonly SampleDoc[] = [
  {
    filename: 'Home insurance policy.txt',
    contentType: 'text/plain',
    tags: ['home', 'finance'],
    notes: 'Renews every spring',
    age: 2,
    content:
      'HOME INSURANCE SCHEDULE (sample)\n\nPolicy holder: Rowan Ellery\nPolicy number: HX-000-4821\nAddress: 14 Alder Row, Exampleton\nBuildings cover: 250,000\nContents cover: 35,000\nExcess: 250\nClaims line: claims@example.com\n',
  },
  {
    filename: 'Passport renewal notes.txt',
    contentType: 'text/plain',
    tags: ['identity', 'travel'],
    notes: 'Photos needed',
    age: 9,
    content:
      'Passport renewal (sample)\n\nHolder: Rowan Ellery\nDocument number: X0000000\nStart renewal six months before expiry.\nTake two photos and the current passport.\n',
  },
  {
    filename: 'Household budget.csv',
    contentType: 'text/csv',
    tags: ['finance'],
    notes: '',
    age: 16,
    content:
      'category,monthly,note\nrent,950,paid on the 1st\nenergy,110,fixed tariff\nbroadband,32,\nfood,380,\nsavings,200,emergency fund\n',
  },
  {
    filename: 'Vaccination record.txt',
    contentType: 'text/plain',
    tags: ['health'],
    notes: 'Next booster due',
    age: 31,
    content:
      'Vaccination record (sample)\n\nName: Rowan Ellery\nTetanus booster: recorded\nHepatitis B course: complete\nNext review: in two years\nClinic: clinic@example.com\n',
  },
  {
    filename: 'Floor plan.svg',
    contentType: 'image/svg+xml',
    tags: ['home'],
    notes: 'Measurements for furniture',
    age: 48,
    content:
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 220" width="320" height="220"><rect width="320" height="220" fill="#fff"/><g fill="none" stroke="#223" stroke-width="4"><path d="M10 10h300v200H10zM180 10v110M180 160v50M10 120h110M160 120h20"/></g><g font-family="sans-serif" font-size="14" fill="#223"><text x="60" y="65">Living room</text><text x="210" y="100">Kitchen</text><text x="50" y="170">Bedroom</text></g></svg>',
  },
  {
    filename: 'Ferry booking.txt',
    contentType: 'text/plain',
    tags: ['travel'],
    notes: '',
    age: 60,
    content:
      'Ferry booking (sample)\n\nReference: QZ-77-EXAMPLE\nPassengers: Rowan Ellery, Sasha Ellery\nOutbound: 08:40 from Harbour Quay\nVehicle: one small car\n',
  },
];

export const SAMPLE_NOTE =
  'Spare key is with the neighbour at number 16.\nBoiler serviced in autumn, next one due in twelve months.\nThis is a sample note: edit it as you like.';

export const ALBUMS = ['Coast', 'Hills', 'City', 'Garden'] as const;
export type Album = (typeof ALBUMS)[number];

export interface Photo {
  id: number;
  title: string;
  album: Album;
  age: number;
}

const TITLES: readonly (readonly [string, Album])[] = [
  ['Low tide', 'Coast'],
  ['Ridge walk', 'Hills'],
  ['Harbour lights', 'City'],
  ['First tulips', 'Garden'],
  ['Cliff path', 'Coast'],
  ['Morning mist', 'Hills'],
  ['Rooftops', 'City'],
  ['Herb bed', 'Garden'],
  ['Breakwater', 'Coast'],
  ['Summit cairn', 'Hills'],
  ['Night tram', 'City'],
  ['Apple blossom', 'Garden'],
  ['Evening swim', 'Coast'],
  ['Valley farms', 'Hills'],
  ['Old bridge', 'City'],
  ['Sunflowers', 'Garden'],
];

export const PHOTOS: readonly Photo[] = TITLES.map(([title, album], index) => ({
  id: index,
  title,
  album,
  age: 3 + index * 11,
}));

export interface Snapshot {
  id: string;
  /** Days before today. */
  age: number;
  sizeMib: number;
  checked: boolean;
}

export const SNAPSHOTS: readonly Snapshot[] = [
  ['a41f9c02', 4096],
  ['7be03d18', 4088],
  ['c95a11e7', 4071],
  ['1d6f80ab', 4063],
  ['f02c47d9', 4050],
  ['38ea5b64', 4042],
  ['9a17c3f5', 4031],
].map(([id, sizeMib], age) => ({
  id: id as string,
  sizeMib: sizeMib as number,
  age,
  checked: age > 0,
}));

export const BACKUP_LIMIT_MIB = 10 * 1024;

export const CHECK_STEPS = [
  'Open the encrypted restic repository',
  'Read the snapshot index',
  'Verify pack files against their hashes',
  'Record the result for the status page',
] as const;

export const DRILL_STEPS = [
  'Restore the latest snapshot into a temporary folder',
  'Load the database dump into a clean Postgres',
  'Start Immich on an isolated network and port',
  'Check that the restored library answers over its API',
  'Record the outcome in the restore log and clean up',
] as const;

/** Media volume over the last 30 days, in GB. */
export const MEDIA_GB: readonly number[] = Array.from({ length: 30 }, (_, day) =>
  Number((55.6 + day * 0.19 + (day % 7 === 5 ? 0.3 : 0)).toFixed(1))
);

export const SERVICES = [
  { name: 'Immich server', detail: 'healthy' },
  { name: 'Machine learning', detail: 'healthy' },
  { name: 'Redis', detail: 'healthy' },
  { name: 'Postgres', detail: 'healthy' },
] as const;
