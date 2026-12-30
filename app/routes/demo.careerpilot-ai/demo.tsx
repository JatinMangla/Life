import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { DemoShell } from '~/components/demo';
import type { DemoNavItem, TourStep } from '~/components/demo';
import { Applications } from './applications';
import { AppContext } from './context';
import type { AppContextValue } from './context';
import { Inbox } from './inbox';
import { Interview } from './interview';
import { Jobs } from './jobs';
import { AI_LIMIT, AI_WARN_AT, counts, initialState, needsAction, reducer } from './logic';
import { ProfileScreen } from './profile';
import { Resume } from './resume';
import { Tailor } from './tailor';
import { Today } from './today';
import styles from './careerpilot.module.css';

const tour: TourStep[] = [
  { title: 'One search, one place', body: 'The screens follow the order of a job hunt: resume, matches, applications, replies and practice.', target: 'nav' },
  { title: 'What to do next', body: 'The start screen names the single most useful step, based on where each application stands.', view: 'today', target: 'next' },
  { title: 'Scored matches', body: 'Openings from company boards, scored 0 to 100 against the profile. Filter, save or remove them.', view: 'jobs', target: 'matches' },
  { title: 'Why it scored that', body: 'Each job shows pros, cons, security and outlook. From here you save it or tailor your resume to it.', view: 'jobs', target: 'job-detail' },
  { title: 'Tailor with approval', body: 'The AI proposes changes and asks before claiming anything new. You approve, edit and only then keep it.', view: 'tailor', target: 'tailor' },
  { title: 'You press Submit', body: 'Nothing is sent for you. Open an application, then confirm whether you submitted it.', view: 'applications', target: 'board' },
  { title: 'Replies, triaged', body: 'Job mail is sorted and linked to applications, with a drafted reply you can edit.', view: 'inbox', target: 'mail' },
  { title: 'Rehearse the interview', body: 'Answer questions for a chosen job. The score and follow-up depend on what you write.', view: 'interview', target: 'interview' },
  { title: 'Staying on the free tier', body: 'Every simulated AI call counts towards the daily allowance, with a warning as it gets close.', view: 'today', target: 'usage' },
];

export const CareerPilotDemo = ({ today }: { today: string }) => {
  const [state, dispatch] = useReducer(reducer, today, initialState);
  const [busy, setBusy] = useState<ReadonlySet<string>>(new Set());
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  const stopAll = () => {
    timers.current.forEach(clearTimeout);
    timers.current.clear();
  };

  useEffect(() => stopAll, []);

  const runAi = useMemo<AppContextValue['runAi']>(
    () =>
      (key, done, counted = true) => {
        if (timers.current.has(key)) return;
        setBusy(current => new Set(current).add(key));
        timers.current.set(
          key,
          setTimeout(() => {
            timers.current.delete(key);
            setBusy(current => new Set([...current].filter(entry => entry !== key)));
            if (counted) dispatch({ type: 'ai' });
            done();
          }, 900)
        );
      },
    []
  );

  const context = useMemo(() => ({ state, dispatch, busy, runAi }), [state, busy, runAi]);
  const { ready, opened } = counts(state);
  const left = Math.max(0, AI_LIMIT - state.aiCalls);

  const nav: DemoNavItem[] = [
    { id: 'today', label: 'Today', icon: 'home' },
    { id: 'resume', label: 'Resume review', icon: 'file', group: 'Resume' },
    { id: 'tailor', label: 'Tailor to a job', icon: 'sparkles', group: 'Resume' },
    { id: 'jobs', label: 'Job matches', icon: 'search', group: 'Find and apply' },
    { id: 'applications', label: 'Applications', icon: 'send', group: 'Find and apply', badge: ready + opened },
    { id: 'inbox', label: 'Job inbox', icon: 'inbox', group: 'Follow up', badge: needsAction(state).length },
    { id: 'interview', label: 'Mock interview', icon: 'mic', group: 'Get better' },
    { id: 'profile', label: 'Profile', icon: 'user', group: 'You' },
  ];

  const screens: Record<string, () => ReactElement> = {
    today: Today,
    resume: Resume,
    tailor: Tailor,
    jobs: Jobs,
    applications: Applications,
    inbox: Inbox,
    interview: Interview,
    profile: ProfileScreen,
  };

  return (
    <AppContext.Provider value={context}>
      <DemoShell
        slug="careerpilot-ai"
        product="CareerPilot AI"
        logo="briefcase"
        nav={nav}
        tour={tour}
        welcome="You are signed in as Maya Fernandes, an invented frontend engineer who is job hunting. All companies and emails are made up. AI replies are simulated and nothing is sent anywhere."
        sidebarFooter={
          <>
            <p className={styles.strong}>{state.profile.name}</p>
            <p>
              {left} of {AI_LIMIT} AI calls left today
            </p>
          </>
        }
        onReset={() => {
          stopAll();
          setBusy(new Set());
          dispatch({ type: 'reset', today });
        }}
      >
        {view => {
          const Screen = screens[view] ?? Today;

          return (
            <>
              {state.aiCalls >= AI_WARN_AT && (
                <p className={styles.warning}>
                  <strong>Gemini AI calls (free tier):</strong> {state.aiCalls} of {AI_LIMIT} used
                  today.{' '}
                  {state.aiCalls >= AI_LIMIT
                    ? 'Past the free allowance, expect rate-limited answers until it resets.'
                    : 'Approaching the free limit.'}
                </p>
              )}
              <Screen />
            </>
          );
        }}
      </DemoShell>
    </AppContext.Provider>
  );
};
