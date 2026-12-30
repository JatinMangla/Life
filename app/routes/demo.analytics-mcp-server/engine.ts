// The tool engine: pure functions over the sample data, including the safety rails.
import { addDays } from '~/utils/demo';
import {
  apps,
  orgId,
  projectsByTeam,
  seedClaims,
  seeded,
  signedIn,
  tasks,
  timezone,
  visibleTo,
} from './data';
import type { AppName, Claim, Person } from './data';

export const BATCH_CAP = 10;
export const BUDGET_BYTES = 3.5 * 1024 * 1024;
export const ROSTER_TTL = 90_000;

export type Area = 'Identity' | 'Time tracking' | 'Time claims' | 'Screenshots';

export const tools = [
  { name: 'whoami', area: 'Identity', summary: 'Who the token belongs to', params: [] },
  { name: 'people_list', area: 'Identity', summary: 'Members you can see', params: [] },
  { name: 'people_find', area: 'Identity', summary: 'Match names to ids', params: ['names'] },
  { name: 'time_day', area: 'Time tracking', summary: 'One person, one day', params: ['person', 'date'] },
  { name: 'time_team', area: 'Time tracking', summary: 'Totals for everyone', params: ['range'] },
  { name: 'time_timeline', area: 'Time tracking', summary: 'Blocks through a day', params: ['person', 'date'] },
  { name: 'time_compare', area: 'Time tracking', summary: 'Several people over a range', params: ['names', 'range'] },
  { name: 'claims_list', area: 'Time claims', summary: 'Claims by status', params: ['status'] },
  { name: 'claims_get', area: 'Time claims', summary: 'One claim in full', params: ['claim'] },
  { name: 'claims_submit', area: 'Time claims', summary: 'Submit your own claim', params: ['date', 'hours', 'reason', 'confirm'] },
  { name: 'shots_list', area: 'Screenshots', summary: 'Paths for a person and day', params: ['person', 'date'] },
  { name: 'shots_fetch', area: 'Screenshots', summary: 'Images for explicit paths', params: ['paths', 'size'] },
] as const satisfies readonly {
  name: string;
  area: Area;
  summary: string;
  params: readonly string[];
}[];

export type ToolName = (typeof tools)[number]['name'];
export type ParamName = (typeof tools)[number]['params'][number];
export type Args = Record<string, string | number | boolean | string[] | undefined>;

export type Outcome = 'ok' | 'dry run' | 'written' | 'partial' | 'refused';

export interface AuditEntry {
  seq: number;
  at: number;
  caller: string;
  tool: ToolName;
  outcome: Outcome;
  detail: string;
  /** Screenshot paths actually accessed. */
  paths: string[];
}

export interface StoredKey {
  holds: string;
  /** Epoch ms, or null when the key never expires. */
  expiresAt: number | null;
  /** Value the OAuth steps check against. */
  value?: string;
}

export interface World {
  today: string;
  claims: Claim[];
  keys: Record<string, StoredKey>;
  audit: AuditEntry[];
}

export interface Shot {
  path: string;
  personId: string;
  date: string;
  time: string;
  app: AppName;
  fullBytes: number;
  thumbBytes: number;
}

export interface Fetched {
  path: string;
  time: string;
  app: AppName;
  bytes: number;
}

export interface CallResult {
  tool: ToolName;
  args: Args;
  outcome: Outcome;
  data: Record<string, unknown>;
  durationMs: number;
  /** Set when the call needed the member list. */
  cache?: 'hit' | 'miss';
  images?: Fetched[];
}

export const createWorld = (today: string): World => ({
  today,
  claims: seedClaims(today),
  keys: {},
  audit: [],
});

export const duration = (minutes: number) => {
  const hours = Math.floor(minutes / 60);
  const rest = Math.round(minutes % 60);

  if (!hours) return `${rest}m`;
  return rest ? `${hours}h ${rest}m` : `${hours}h`;
};

export const megabytes = (bytes: number) =>
  bytes < 1024 * 1024
    ? `${Math.round(bytes / 1024)} KB`
    : `${(bytes / 1024 / 1024).toFixed(2)} MB`;

const weekday = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();

export const ranges = ['today', 'yesterday', 'this_week', 'last_week'] as const;
export type Range = (typeof ranges)[number];

/** Relative dates are resolved here, in the organisation's timezone, not by the model. */
export function resolveRange(today: string, range: string) {
  const monday = addDays(today, -((weekday(today) + 6) % 7));

  if (range === 'today') return { from: today, to: today };
  if (range === 'yesterday') return { from: addDays(today, -1), to: addDays(today, -1) };
  if (range === 'this_week') return { from: monday, to: today };
  if (range === 'last_week') return { from: addDays(monday, -7), to: addDays(monday, -1) };
  if (/^\d{4}-\d{2}-\d{2}$/.test(range)) return { from: range, to: range };
  return null;
}

/** Weekends are left out of multi-day totals. */
function daysIn({ from, to }: { from: string; to: string }) {
  const days: string[] = [];

  for (let date = from; date <= to; date = addDays(date, 1)) {
    if (from === to || (weekday(date) !== 0 && weekday(date) !== 6)) days.push(date);
  }

  return days;
}

export function dayBlocks(person: Person, date: string) {
  const projects = projectsByTeam[person.team];
  const starts = [540, 660, 810, 930];

  return starts.map((start, index) => {
    const key = `${person.id}${date}${index}`;
    const length = seeded(key, 65, index === 1 || index === 3 ? 110 : 115);

    return {
      start,
      minutes: length,
      project: projects[seeded(`p${key}`, 0, projects.length - 1)]!,
      task: tasks[seeded(`t${key}`, 0, tasks.length - 1)]!,
    };
  });
}

const trackedMinutes = (person: Person, dates: readonly string[]) =>
  dates.reduce(
    (total, date) => total + dayBlocks(person, date).reduce((sum, b) => sum + b.minutes, 0),
    0
  );

const clock = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

/** Fourteen captures through an afternoon, 13:00 to 17:20. */
export function shotsFor(personId: string, date: string): Shot[] {
  return Array.from({ length: 14 }, (_, index) => {
    const time = clock(780 + index * 20);
    const path = `shots/${personId}/${date}/${time.replace(':', '')}.webp`;

    return {
      path,
      personId,
      date,
      time,
      app: apps[seeded(path, 0, apps.length - 1)]!,
      fullBytes: seeded(`f${path}`, 560, 880) * 1024,
      thumbBytes: seeded(`s${path}`, 28, 46) * 1024,
    };
  });
}

export function shotByPath(path: string): Shot | undefined {
  const [, personId, date] = path.split('/');
  if (!personId || !date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return undefined;

  return shotsFor(personId, date).find(shot => shot.path === path);
}

export const rosterKey = (callerId: string) => `roster:${orgId}:${callerId}`;

const text = (value: Args[string]) => (typeof value === 'string' ? value.trim() : '');
const list = (value: Args[string]) =>
  (Array.isArray(value) ? value : text(value).split(/[,\n]/))
    .map(item => item.trim())
    .filter(Boolean);

export function matchPeople(names: readonly string[], members: readonly Person[]) {
  const matched: Person[] = [];
  const unmatched: string[] = [];

  for (const name of names) {
    const needle = name.toLowerCase();
    const found = members.find(
      item =>
        item.id === needle ||
        item.name.toLowerCase() === needle ||
        item.name.toLowerCase().split(' ')[0] === needle
    );

    if (found) matched.push(found);
    else unmatched.push(name);
  }

  return { matched, unmatched };
}

interface Handled {
  outcome?: Outcome;
  data: Record<string, unknown>;
  detail: string;
  paths?: string[];
  images?: Fetched[];
  claims?: Claim[];
}

const refuse = (error: string): Handled => ({
  outcome: 'refused',
  data: { error },
  detail: error,
});

const needsRoster: readonly ToolName[] = [
  'people_list',
  'people_find',
  'time_day',
  'time_team',
  'time_timeline',
  'time_compare',
  'claims_list',
  'claims_get',
  'shots_list',
  'shots_fetch',
];

function handle(world: World, tool: ToolName, args: Args, caller: string): Handled {
  const members = visibleTo(caller);
  const { today } = world;
  const nameOf = (id: string) => members.find(item => item.id === id)?.name ?? id;
  const onePerson = () => matchPeople([text(args.person)], members).matched[0];
  const oneDay = () => resolveRange(today, text(args.date) || 'yesterday');
  const notVisible = `No one called "${text(args.person)}" is in your member list.`;

  switch (tool) {
    case 'whoami': {
      const me = members.find(item => item.id === caller)!;
      return {
        data: { id: me.id, name: me.name, role: me.role, timezone, canSee: members.length },
        detail: `Identity of ${me.name}`,
      };
    }

    case 'people_list':
      return {
        data: {
          total: members.length,
          members: members.map(({ id, name, role }) => ({ id, name, role })),
        },
        detail: `${members.length} members`,
      };

    case 'people_find': {
      const names = list(args.names);
      if (!names.length) return refuse('Give at least one name.');
      const { matched, unmatched } = matchPeople(names, members);

      return {
        data: { matched: matched.map(({ id, name }) => ({ id, name })), unmatched },
        detail: `${matched.length} of ${names.length} names matched`,
      };
    }

    case 'time_day': {
      const person = onePerson();
      const range = oneDay();
      if (!person) return refuse(notVisible);
      if (!range) return refuse('Date must be today, yesterday or YYYY-MM-DD.');
      const blocks = dayBlocks(person, range.from);
      const total = blocks.reduce((sum, block) => sum + block.minutes, 0);

      return {
        data: {
          person: person.name,
          date: range.from,
          timezone,
          tracked: duration(total),
          entries: blocks.map(block => ({
            project: block.project,
            task: block.task,
            time: duration(block.minutes),
          })),
        },
        detail: `${person.name}, ${range.from}`,
      };
    }

    case 'time_timeline': {
      const person = onePerson();
      const range = oneDay();
      if (!person) return refuse(notVisible);
      if (!range) return refuse('Date must be today, yesterday or YYYY-MM-DD.');

      return {
        data: {
          person: person.name,
          date: range.from,
          timezone,
          blocks: dayBlocks(person, range.from).map(block => ({
            from: clock(block.start),
            to: clock(block.start + block.minutes),
            project: block.project,
          })),
        },
        detail: `${person.name}, ${range.from}`,
      };
    }

    case 'time_team':
    case 'time_compare': {
      const range = resolveRange(today, text(args.range) || 'last_week');
      if (!range) return refuse('Range must be today, yesterday, this_week or last_week.');
      let chosen = [...members];

      if (tool === 'time_compare') {
        const names = list(args.names);
        if (names.length < 2) return refuse('Give at least two names to compare.');
        const { matched, unmatched } = matchPeople(names, members);
        if (unmatched.length) return refuse(`Not in your member list: ${unmatched.join(', ')}.`);
        chosen = matched;
      }

      const dates = daysIn(range);
      const rows = chosen
        .map(person => ({ name: person.name, minutes: trackedMinutes(person, dates) }))
        .sort((a, b) => b.minutes - a.minutes);

      return {
        data: {
          from: range.from,
          to: range.to,
          timezone,
          people: rows.map(row => ({ name: row.name, tracked: duration(row.minutes) })),
          total: duration(rows.reduce((sum, row) => sum + row.minutes, 0)),
        },
        detail: `${rows.length} people, ${range.from} to ${range.to}`,
      };
    }

    case 'claims_list': {
      const status = text(args.status) || 'pending';
      const visible = world.claims.filter(
        claim =>
          members.some(item => item.id === claim.personId) &&
          (status === 'all' || claim.status === status)
      );

      return {
        data: {
          status,
          total: visible.length,
          claims: visible.map(claim => ({
            id: claim.id,
            person: nameOf(claim.personId),
            date: claim.date,
            time: duration(claim.minutes),
            reason: claim.reason,
            status: claim.status,
          })),
        },
        detail: `${visible.length} ${status === 'all' ? '' : `${status} `}claims`,
      };
    }

    case 'claims_get': {
      const id = text(args.claim).toUpperCase();
      const claim = world.claims.find(
        item => item.id === id && members.some(member => member.id === item.personId)
      );
      if (!claim) return refuse(`No claim ${id || '(blank)'} is visible to you.`);

      return {
        data: {
          id: claim.id,
          person: nameOf(claim.personId),
          date: claim.date,
          time: duration(claim.minutes),
          reason: claim.reason,
          status: claim.status,
        },
        detail: claim.id,
      };
    }

    case 'claims_submit': {
      const range = oneDay();
      const hours = Number(args.hours);
      const reason = text(args.reason);
      if (!range) return refuse('Date must be today, yesterday or YYYY-MM-DD.');
      if (range.from > today) return refuse('A claim cannot be for a future date.');
      if (!(hours >= 0.25 && hours <= 12)) return refuse('Hours must be between 0.25 and 12.');
      if (!reason) return refuse('A claim needs a reason.');

      const claim: Claim = {
        id: `CL-${101 + world.claims.length}`,
        personId: caller,
        date: range.from,
        minutes: Math.round(hours * 60),
        reason,
        status: 'pending',
      };
      const preview = {
        person: nameOf(caller),
        date: claim.date,
        time: duration(claim.minutes),
        reason,
      };

      // Only the boolean true writes: a string "false" or "yes" must not.
      if (args.confirm !== true) {
        return {
          outcome: 'dry run',
          data: {
            dryRun: true,
            wouldSubmit: preview,
            next: 'Nothing was written. Call again with confirm=true to submit.',
          },
          detail: `Preview of ${preview.time} on ${claim.date}; nothing written`,
        };
      }

      return {
        outcome: 'written',
        data: { submitted: { id: claim.id, ...preview, status: 'pending' } },
        detail: `${claim.id}: ${preview.time} on ${claim.date}`,
        claims: [...world.claims, claim],
      };
    }

    case 'shots_list': {
      const person = onePerson();
      const range = oneDay();
      if (!person) return refuse(notVisible);
      if (!range) return refuse('Date must be today, yesterday or YYYY-MM-DD.');
      const shots = shotsFor(person.id, range.from);

      return {
        data: {
          person: person.name,
          date: range.from,
          total: shots.length,
          paths: shots.map(shot => shot.path),
        },
        detail: `${shots.length} paths for ${person.name}, ${range.from}`,
      };
    }

    case 'shots_fetch': {
      const paths = [...new Set(list(args.paths))];
      if (!paths.length) {
        return refuse('Refused: list the exact paths you want. There is no fetch-all.');
      }

      const size = args.size === 'full' ? 'full' : 'thumbnail';
      const images: Fetched[] = [];
      const skipped: { path: string; reason: string }[] = [];
      let used = 0;
      let taken = 0;

      for (const path of paths) {
        const shot = shotByPath(path);

        if (!shot || !members.some(item => item.id === shot.personId)) {
          skipped.push({ path, reason: 'not found' });
          continue;
        }
        if (taken >= BATCH_CAP) {
          skipped.push({ path, reason: `over the batch cap of ${BATCH_CAP}` });
          continue;
        }
        taken += 1;

        const bytes = size === 'full' ? shot.fullBytes : shot.thumbBytes;
        if (used + bytes > BUDGET_BYTES) {
          skipped.push({ path, reason: 'over the 3.5 MB response budget' });
          continue;
        }

        used += bytes;
        images.push({ path, time: shot.time, app: shot.app, bytes });
      }

      return {
        outcome: skipped.length ? 'partial' : 'ok',
        data: {
          size,
          returned: images.length,
          responseSize: megabytes(used),
          images: images.map(image => ({ path: image.path, size: megabytes(image.bytes) })),
          skipped,
        },
        detail: `${images.length} ${size} image${images.length === 1 ? '' : 's'} returned, ${skipped.length} skipped`,
        paths: images.map(image => image.path),
        images,
      };
    }
  }
}

export function runTool(
  world: World,
  tool: ToolName,
  args: Args,
  now: number,
  caller: string = signedIn
): { world: World; result: CallResult } {
  let cache: CallResult['cache'];
  let keys = world.keys;

  // Every tool resolves names against one member list, cached per caller.
  if (needsRoster.includes(tool)) {
    const key = rosterKey(caller);
    cache = (keys[key]?.expiresAt ?? 0) > now ? 'hit' : 'miss';

    if (cache === 'miss') {
      const holds = `Member list as ${caller} sees it (${visibleTo(caller).length} people)`;
      keys = { ...keys, [key]: { holds, expiresAt: now + ROSTER_TTL } };
    }
  }

  const handled = handle(world, tool, args, caller);
  const outcome = handled.outcome ?? 'ok';
  const seq = world.audit.length + 1;
  const durationMs =
    seeded(`${tool}${seq}`, 60, 140) +
    (cache === 'miss' ? 190 : 0) +
    (handled.images?.length ?? 0) * 35;

  const entry: AuditEntry = {
    seq,
    at: now,
    caller,
    tool,
    outcome,
    detail: handled.detail,
    paths: handled.paths ?? [],
  };

  return {
    world: {
      ...world,
      claims: handled.claims ?? world.claims,
      keys,
      audit: [...world.audit, entry],
    },
    result: {
      tool,
      args,
      outcome,
      data: handled.data,
      durationMs,
      cache,
      images: handled.images,
    },
  };
}

export interface Config {
  serverless: boolean;
  durableStore: boolean;
  production: boolean;
  fixedUrl: boolean;
}

/** Start-up aborts on unsafe combinations instead of running degraded. */
export function startupCheck({ serverless, durableStore, production, fixedUrl }: Config) {
  const problems: string[] = [];

  if (serverless && !durableStore) {
    problems.push('Serverless with no durable store: sign-ins would vanish between requests.');
  }
  if (production && !fixedUrl) {
    problems.push('Production with no fixed public URL: OAuth addresses could not be trusted.');
  }

  return problems;
}
