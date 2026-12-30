import { addDays, formatDate } from '~/utils/demo';
import { findings, freshJobs, history, initialProfile, seedJobs, seedMail } from './data';
import type { Job, Mail, Profile } from './data';
import type { Feedback, Materials, TailorPlan } from './writing';

export const AI_LIMIT = 250;
export const AI_WARN_AT = 200;
export const SEARCH_LIMIT = 200;

export const OUTCOMES = {
  applied: 'Awaiting reply',
  replied: 'Replied',
  screen: 'Screening call',
  interview: 'Interview',
  offer: 'Offer',
  rejected: 'Rejected',
  ghosted: 'No reply',
} as const;

export type Outcome = keyof typeof OUTCOMES;
export type Stage = 'ready' | 'opened' | 'submitted';

export interface Application extends Materials {
  id: string;
  jobId: string;
  title: string;
  company: string;
  score: number;
  stage: Stage;
  outcome?: Outcome;
  preparedOn: string;
  submittedOn?: string;
}

export interface Draft {
  plan: TailorPlan;
  accepted: Record<string, boolean>;
  answer: string;
  materials?: Materials;
}

export interface InterviewTurn {
  question: string;
  answer: string;
  feedback: Feedback;
}

export interface Interview {
  jobId: string;
  turns: InterviewTurn[];
}

export interface PastSession {
  title: string;
  company: string;
  score: number;
  date: string;
}

export interface State {
  today: string;
  profile: Profile;
  jobs: Job[];
  saved: string[];
  removed: string[];
  applications: Application[];
  drafts: Record<string, Draft>;
  mail: Mail[];
  handled: string[];
  replies: Record<string, string>;
  /** Finding id to whether the rewrite was taken or waved away. */
  reviewed: Record<string, 'accepted' | 'dismissed'>;
  interview?: Interview;
  sessions: PastSession[];
  aiCalls: number;
  searches: number;
  tailorJobId: string;
  openJobId: string;
}

export function initialState(today: string): State {
  const past: Application[] = history.map((entry, index) => ({
    id: `past-${index}`,
    jobId: `past-${index}`,
    title: entry.title,
    company: entry.company,
    score: entry.score,
    stage: 'submitted',
    outcome: entry.outcome,
    preparedOn: addDays(today, -entry.daysAgo),
    submittedOn: addDays(today, -entry.daysAgo),
    highlights: 'Summary: frontend engineer with 4 years of React and TypeScript.',
    letter: `Dear ${entry.company} team,\n\nI am applying for the ${entry.title.toLowerCase()} role.\n\nKind regards,\n${initialProfile.name}`,
    answers: [{ question: 'What is your notice period?', answer: initialProfile.noticePeriod }],
  }));

  const waiting: Application[] = (
    [
      ['bramble', 'ready', 1],
      ['pennant', 'opened', 2],
    ] as const
  ).map(([jobId, stage, daysAgo]) => {
    const job = seedJobs.find(entry => entry.id === jobId)!;

    return {
      id: jobId,
      jobId,
      title: job.title,
      company: job.company,
      score: job.score,
      stage,
      preparedOn: addDays(today, -daysAgo),
      highlights: `Summary: frontend engineer with 4 years in ${job.skills.slice(0, 2).join(' and ')}.`,
      letter: `Dear ${job.company} team,\n\nI am applying for the ${job.title.toLowerCase()} role. ${job.summary}\n\nKind regards,\n${initialProfile.name}`,
      answers: [{ question: 'What is your notice period?', answer: initialProfile.noticePeriod }],
    };
  });

  return {
    today,
    profile: initialProfile,
    jobs: seedJobs,
    saved: ['lumen', 'tidewell'],
    removed: [],
    applications: [...waiting, ...past],
    drafts: {},
    mail: seedMail,
    handled: ['m4'],
    replies: {},
    reviewed: {},
    sessions: [
      { title: 'Frontend engineer', company: 'Halcyon Rail', score: 62, date: addDays(today, -12) },
    ],
    aiCalls: 196,
    searches: 61,
    tailorJobId: 'lumen',
    openJobId: '',
  };
}

export type Action =
  | { type: 'reset'; today: string }
  | { type: 'ai' }
  | { type: 'save'; jobId: string }
  | { type: 'remove'; jobId: string }
  | { type: 'restore' }
  | { type: 'openJob'; jobId: string }
  | { type: 'checkBoards' }
  | { type: 'analyse' }
  | { type: 'tailorJob'; jobId: string }
  | { type: 'plan'; jobId: string; plan: TailorPlan }
  | { type: 'draft'; jobId: string; patch: Partial<Draft> }
  | { type: 'discard'; jobId: string }
  | { type: 'approve'; jobId: string }
  | { type: 'stage'; id: string; stage: Stage }
  | { type: 'outcome'; id: string; outcome: Outcome }
  | { type: 'withdraw'; id: string }
  | { type: 'syncMail' }
  | { type: 'handled'; id: string }
  | { type: 'reply'; id: string; text: string }
  | { type: 'review'; id: string; verdict?: 'accepted' | 'dismissed' }
  | { type: 'interviewStart'; jobId: string }
  | { type: 'interviewAnswer'; turn: InterviewTurn; last: boolean }
  | { type: 'interviewEnd' }
  | { type: 'profile'; profile: Profile };

const toggle = (list: string[], id: string) =>
  list.includes(id) ? list.filter(entry => entry !== id) : [...list, id];

const patchApp = (state: State, id: string, patch: Partial<Application>): State => ({
  ...state,
  applications: state.applications.map(app => (app.id === id ? { ...app, ...patch } : app)),
});

/** A reply for the application submitted most recently that has not had one. */
function replyFor(state: State): Mail | undefined {
  const app = state.applications.find(
    entry =>
      entry.stage === 'submitted' &&
      entry.outcome === 'applied' &&
      !state.mail.some(mail => mail.company === entry.company)
  );
  if (!app) return;

  return {
    id: `sync-${app.id}`,
    from: `${app.company} hiring team`,
    address: 'careers@example.com',
    subject: `Your application: ${app.title}`,
    daysAgo: 0,
    category: 'applied_reply',
    company: app.company,
    body: `Thank you for applying for the ${app.title.toLowerCase()} role. We would like to arrange a first call with the hiring manager. When are you free?`,
    summary: 'Screening call offered. They want your availability.',
    action: 'Reply with availability',
    outcome: 'screen',
  };
}

export function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'reset':
      return initialState(action.today);
    case 'ai':
      return { ...state, aiCalls: state.aiCalls + 1 };
    case 'save':
      return { ...state, saved: toggle(state.saved, action.jobId) };
    case 'remove':
      return { ...state, removed: [...state.removed, action.jobId], openJobId: '' };
    case 'restore':
      return { ...state, removed: [] };
    case 'openJob':
      return { ...state, openJobId: action.jobId };
    case 'checkBoards': {
      const added = freshJobs.filter(job => !state.jobs.some(entry => entry.id === job.id));
      return { ...state, jobs: [...added, ...state.jobs] };
    }
    case 'analyse':
      return {
        ...state,
        jobs: state.jobs.map(job =>
          job.analysed
            ? job
            : {
                ...job,
                analysed: true,
                score: job.score + 6,
                salary: 'Around £55,000 to £65,000 (estimate)',
                pros: [`Uses ${job.skills.join(' and ')}, both on your resume`, `${job.mode} working`],
                cons: ['Salary is not published', 'Short posting, so little detail on the team'],
                security: 'Unclear: little public detail',
                outlook: 'Reasonable',
              }
        ),
      };
    case 'tailorJob':
      return { ...state, tailorJobId: action.jobId };
    case 'plan':
      return {
        ...state,
        drafts: {
          ...state.drafts,
          [action.jobId]: {
            plan: action.plan,
            accepted: Object.fromEntries(action.plan.changes.map(change => [change.id, true])),
            answer: '',
          },
        },
      };
    case 'draft': {
      const draft = state.drafts[action.jobId];
      if (!draft) return state;
      return { ...state, drafts: { ...state.drafts, [action.jobId]: { ...draft, ...action.patch } } };
    }
    case 'discard': {
      const { [action.jobId]: _, ...drafts } = state.drafts;
      return { ...state, drafts };
    }
    case 'approve': {
      const materials = state.drafts[action.jobId]?.materials;
      const job = state.jobs.find(entry => entry.id === action.jobId);
      if (!materials || !job || state.applications.some(app => app.jobId === job.id)) return state;
      const { [action.jobId]: _, ...drafts } = state.drafts;

      return {
        ...state,
        drafts,
        applications: [
          {
            ...materials,
            id: job.id,
            jobId: job.id,
            title: job.title,
            company: job.company,
            score: job.score,
            stage: 'ready',
            preparedOn: state.today,
          },
          ...state.applications,
        ],
      };
    }
    case 'stage': {
      const submitted = action.stage === 'submitted';
      const next = patchApp(state, action.id, {
        stage: action.stage,
        outcome: submitted ? 'applied' : undefined,
        submittedOn: submitted ? state.today : undefined,
      });
      // Newest first, so the latest send leads its column.
      const moved = next.applications.find(app => app.id === action.id);
      return moved
        ? { ...next, applications: [moved, ...next.applications.filter(app => app !== moved)] }
        : next;
    }
    case 'outcome':
      return patchApp(state, action.id, { outcome: action.outcome });
    case 'withdraw':
      return { ...state, applications: state.applications.filter(app => app.id !== action.id) };
    case 'syncMail': {
      const mail = replyFor(state);
      return mail ? { ...state, mail: [mail, ...state.mail] } : state;
    }
    case 'handled':
      return { ...state, handled: toggle(state.handled, action.id) };
    case 'reply':
      return { ...state, replies: { ...state.replies, [action.id]: action.text } };
    case 'review': {
      const { [action.id]: _, ...reviewed } = state.reviewed;
      return {
        ...state,
        reviewed: action.verdict ? { ...reviewed, [action.id]: action.verdict } : reviewed,
      };
    }
    case 'interviewStart':
      return { ...state, interview: { jobId: action.jobId, turns: [] } };
    case 'interviewAnswer': {
      if (!state.interview) return state;
      const turns = [...state.interview.turns, action.turn];
      const job = state.jobs.find(entry => entry.id === state.interview!.jobId);
      const sessions =
        action.last && job
          ? [
              { title: job.title, company: job.company, score: average(turns), date: state.today },
              ...state.sessions,
            ]
          : state.sessions;

      return { ...state, sessions, interview: { ...state.interview, turns } };
    }
    case 'interviewEnd':
      return { ...state, interview: undefined };
    case 'profile':
      return { ...state, profile: action.profile };
  }
}

export const average = (turns: readonly InterviewTurn[]) =>
  turns.length
    ? Math.round(turns.reduce((sum, turn) => sum + turn.feedback.score, 0) / turns.length)
    : 0;

export const visibleJobs = (state: State) =>
  state.jobs.filter(job => !state.removed.includes(job.id));

export const needsAction = (state: State) =>
  state.mail.filter(mail => mail.action && !state.handled.includes(mail.id));

export function counts(state: State) {
  const inStage = (stage: Stage) => state.applications.filter(app => app.stage === stage);
  const sent = inStage('submitted');
  const got = (...outcomes: Outcome[]) =>
    sent.filter(app => app.outcome && outcomes.includes(app.outcome)).length;
  const replied = got('replied', 'screen', 'interview', 'offer', 'rejected');

  return {
    needsYou: Object.keys(state.drafts).length,
    ready: inStage('ready').length,
    opened: inStage('opened').length,
    submitted: sent.length,
    replied,
    screen: got('screen', 'interview', 'offer'),
    interview: got('interview', 'offer'),
    offer: got('offer'),
    replyRate: sent.length ? Math.round((replied / sent.length) * 100) : 0,
  };
}

const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

/** Eight seven-day buckets, the last one ending today. */
export function weekly(state: State) {
  const weeks = Array.from({ length: 8 }, (_, index) => ({
    label: formatDate(addDays(state.today, -(7 - index) * 7 - 6)),
    sent: 0,
    replied: 0,
  }));

  for (const app of state.applications) {
    if (!app.submittedOn) continue;
    const week = weeks[7 - Math.floor(daysBetween(app.submittedOn, state.today) / 7)];
    if (!week) continue;
    week.sent += 1;
    if (app.outcome && !['applied', 'ghosted'].includes(app.outcome)) week.replied += 1;
  }

  return weeks;
}

export interface NextAction {
  headline: string;
  detail: string;
  view: string;
  cta: string;
}

/** Same priority as the real app: unblock, confirm, send, then find more. */
export function nextAction(state: State): NextAction {
  const { needsYou, opened, ready } = counts(state);
  const plural = (n: number) => (n === 1 ? '' : 's');

  if (needsYou)
    return {
      headline: `Finish ${needsYou} tailoring draft${plural(needsYou)}`,
      detail: 'Nothing new is claimed or sent until you have approved it.',
      view: 'tailor',
      cta: 'Review draft',
    };
  if (opened)
    return {
      headline: `Confirm ${opened} opened ${opened === 1 ? 'application' : 'applications'}`,
      detail: 'Until you say you pressed Submit, it is not counted as an application.',
      view: 'applications',
      cta: 'Confirm now',
    };
  if (ready)
    return {
      headline: `Open ${ready} ready application${plural(ready)}`,
      detail: 'Everything is prepared. You read it and press Submit on the employer’s form.',
      view: 'applications',
      cta: 'Open applications',
    };

  return {
    headline: 'Pick your next job to apply for',
    detail: 'Nothing is waiting. Choose a strong match and tailor your resume to it.',
    view: 'jobs',
    cta: 'See matches',
  };
}

export function resumeScores(state: State) {
  const gain = findings
    .filter(finding => state.reviewed[finding.id] === 'accepted')
    .reduce((sum, finding) => sum + finding.gain, 0);

  return { overall: 64 + gain, ats: Math.min(96, 68 + gain) };
}
