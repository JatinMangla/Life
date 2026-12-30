// The scripted assistant: keyword matching, real tool calls, answers built from their results.
import { formatDate } from '~/utils/demo';
import { people, visibleTo, signedIn } from './data';
import { duration, resolveRange, runTool, shotsFor } from './engine';
import type { Args, CallResult, Fetched, ToolName, World } from './engine';

export const suggestions = [
  'What did Priya work on yesterday?',
  'Claim 2 hours for yesterday: client workshop away from my desk',
  'Which time claims are pending?',
  'Who tracked the most hours last week?',
  'Show me what Tobias was doing yesterday afternoon',
  'Compare Ines, Kwame and Hana last week',
  'Approve all the pending claims',
] as const;

export const capabilities = [
  'What one person worked on today or yesterday',
  'Team hours for this week or last week, or a comparison of named people',
  'Which time claims are pending, approved or rejected',
  'Screenshot thumbnails for a named person',
  'Submitting your own time claim, with a preview first',
  'Who you are signed in as',
];

export interface Reply {
  calls: CallResult[];
  text: string;
  lines: string[];
  images?: Fetched[];
  /** Arguments waiting for the visitor to confirm a write. */
  confirm?: Args;
  fallback?: boolean;
}

interface Run {
  (tool: ToolName, args: Args): CallResult;
}

const day = (date: unknown) =>
  formatDate(String(date), { weekday: 'long', day: 'numeric', month: 'long' });

const namesIn = (question: string) => {
  const words = question.toLowerCase().split(/[^a-z]+/);

  return people
    .map(item => ({ item, at: words.indexOf(item.id) }))
    .filter(found => found.at >= 0)
    .sort((a, b) => a.at - b.at)
    .map(found => found.item.id);
};

function parseClaim(question: string) {
  const amount = /(\d+(?:\.\d+)?)\s*(hours?|hrs?|h\b|minutes?|mins?)/i.exec(question);
  const hours = amount
    ? Number(amount[1]) / (amount[2]!.toLowerCase().startsWith('m') ? 60 : 1)
    : undefined;
  const after = /(?::|\bbecause\b|\bfor the\b|\breason\b)\s*(.+)$/i.exec(question);
  const reason = after?.[1]?.replace(/[.?]+$/, '').trim();
  const date = /\btoday\b/i.test(question) ? 'today' : 'yesterday';

  return { date, hours, reason };
}

function answer(question: string, run: Run, today: string): Omit<Reply, 'calls'> {
  const q = question.toLowerCase();
  const names = namesIn(question);
  const range = q.includes('this week') ? 'this_week' : 'last_week';
  const date = q.includes('today') ? 'today' : 'yesterday';
  const failed = (result: CallResult) => ({ text: String(result.data.error), lines: [] });

  if (/\b(approve|reject|delete|remove|decline)\b/.test(q)) {
    return {
      text: 'I cannot do that. No tool on this server can approve, reject or delete anything; that stays with a person in the product. I can list the claims so you can decide.',
      lines: [],
    };
  }

  if (/\b(claim|submit)\b/.test(q) && /\d/.test(q)) {
    const { hours, reason, date: claimDate } = parseClaim(question);

    if (hours === undefined || !reason) {
      return {
        text: 'I need the amount and a reason. For example: Claim 2 hours for yesterday: client workshop away from my desk.',
        lines: [],
      };
    }

    const args = { date: claimDate, hours, reason };
    const result = run('claims_submit', args);
    if (result.outcome === 'refused') return failed(result);

    return {
      text: 'This was a dry run, so nothing has been written yet. Check the details and confirm if they are right.',
      lines: [
        `Date: ${day(resolveRange(today, claimDate)!.from)}`,
        `Time: ${duration(Math.round(hours * 60))}`,
        `Reason: ${reason}`,
      ],
      confirm: args,
    };
  }

  if (/\bclaims?\b/.test(q)) {
    const status = q.includes('approved')
      ? 'approved'
      : q.includes('rejected')
        ? 'rejected'
        : 'pending';
    const result = run('claims_list', { status });
    const claims = result.data.claims as {
      id: string;
      person: string;
      date: string;
      time: string;
      reason: string;
    }[];

    return {
      text: claims.length
        ? `There ${claims.length === 1 ? 'is 1' : `are ${claims.length}`} ${status} time claim${claims.length === 1 ? '' : 's'}.`
        : `There are no ${status} time claims.`,
      lines: claims.map(
        claim =>
          `${claim.id}, ${claim.person}, ${claim.time} on ${day(claim.date)}: ${claim.reason}`
      ),
    };
  }

  if (/screenshot|afternoon|screen|looked like/.test(q) && names.length) {
    const person = names[0]!;
    const listed = run('shots_list', { person, date });
    if (listed.outcome === 'refused') return failed(listed);
    const paths = (listed.data.paths as string[]).filter((_, index) => index % 2 === 0);
    const fetched = run('shots_fetch', { paths, size: 'thumbnail' });
    const images = fetched.images ?? [];

    return {
      text: `Here are ${images.length} thumbnails from ${String(listed.data.person)} on ${day(listed.data.date)}, taken from ${listed.data.total} captures. This access is now in the audit log.`,
      lines: [],
      images,
    };
  }

  if (names.length > 1) {
    const result = run('time_compare', { names, range });
    if (result.outcome === 'refused') return failed(result);
    const rows = result.data.people as { name: string; tracked: string }[];

    return {
      text: `${day(result.data.from)} to ${day(result.data.to)}: ${rows[0]!.name} tracked the most. Together ${String(result.data.total)}. All names were matched against one member list.`,
      lines: rows.map(row => `${row.name}: ${row.tracked}`),
    };
  }

  if (names.length === 1) {
    const result = run('time_day', { person: names[0], date });
    if (result.outcome === 'refused') return failed(result);
    const entries = result.data.entries as { project: string; task: string; time: string }[];

    return {
      text: `${String(result.data.person)} tracked ${String(result.data.tracked)} on ${day(result.data.date)}.`,
      lines: entries.map(entry => `${entry.project}: ${entry.task.toLowerCase()}, ${entry.time}`),
    };
  }

  if (/who am i|signed in|can you see|my access/.test(q)) {
    const result = run('whoami', {});

    return {
      text: `You are signed in as ${String(result.data.name)}, ${String(result.data.role).toLowerCase()}. I can see the same ${visibleTo(signedIn).length} people you can in the product, and no more.`,
      lines: [],
    };
  }

  if (/\b(team|everyone|most|hours|who)\b/.test(q) && /week|today|yesterday/.test(q)) {
    const result = run('time_team', { range: /today|yesterday/.test(q) ? date : range });
    const rows = result.data.people as { name: string; tracked: string }[];

    return {
      text: `${rows[0]!.name} tracked the most: ${rows[0]!.tracked}. The team total from ${day(result.data.from)} to ${day(result.data.to)} is ${String(result.data.total)}.`,
      lines: rows.slice(0, 5).map(row => `${row.name}: ${row.tracked}`),
    };
  }

  return {
    text: 'I cannot answer that in this demo. These are the things I can do:',
    lines: capabilities,
    fallback: true,
  };
}

export function ask(world: World, question: string, now: number) {
  let current = world;
  const calls: CallResult[] = [];
  const run: Run = (tool, args) => {
    const step = runTool(current, tool, args, now);
    current = step.world;
    calls.push(step.result);
    return step.result;
  };
  const reply: Reply = { ...answer(question, run, world.today), calls };

  return { world: current, reply };
}

export function confirmClaim(world: World, args: Args, now: number) {
  const step = runTool(world, 'claims_submit', { ...args, confirm: true }, now);
  const submitted = step.result.data.submitted as { id: string } | undefined;
  const reply: Reply = {
    calls: [step.result],
    text: submitted
      ? `Submitted as ${submitted.id}. It is pending until a person approves it in the product. You can see the call in the audit log.`
      : String(step.result.data.error),
    lines: [],
  };

  return { world: step.world, reply };
}

/** Paths for the rails screen: more than the batch cap allows. */
export const samplePaths = (today: string) =>
  shotsFor('tobias', resolveRange(today, 'yesterday')!.from).map(shot => shot.path);
