import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { DemoShell } from '~/components/demo';
import type { DemoNavItem, TourStep } from '~/components/demo';
import { Assistant } from './assistant';
import { Clients } from './clients';
import { AppContext } from './context';
import type { UiLang } from './context';
import { AGENT } from './data';
import { Day } from './day';
import { initialState, reducer } from './engine';
import { Plans } from './plans';
import { practiceReducer } from './practice';
import { PracticeScreen } from './practice-screen';
import { Safety } from './safety';
import { Sending } from './sending';
import { Team } from './team';
import styles from './voice.module.css';

const tour: TourStep[] = [
  { title: 'One assistant for the day', body: 'Talk or type. The other screens show what the assistant saved, planned and sent.', target: 'nav' },
  { title: 'Press to speak', body: 'Voice is simulated: the words of a sample sentence appear one by one. Your microphone is not used.', view: 'assistant', target: 'mic' },
  { title: 'Follow the story', body: 'Save Hira, ask for a plan, set a call and send the brochure, in English, Hinglish or Hindi.', view: 'assistant', target: 'story' },
  { title: 'Today at a glance', body: 'Calls, meetings and premiums due. A reminder you speak appears here.', view: 'day', target: 'tasks' },
  { title: 'What it remembers', body: 'Each client has notes, policy, tasks, consent and a suggested plan.', view: 'clients', target: 'profile' },
  { title: 'Plans in plain words', body: 'A summary, a talk guide and the source. These are invented sample plans.', view: 'plans', target: 'plan' },
  { title: 'Sending stays in your hands', body: 'Timed brochures can be moved, sent now or cancelled.', view: 'sending', target: 'sending' },
  { title: 'Rehearse the conversation', body: 'An AI client raises a worry, and the feedback depends on your answer.', view: 'practice', target: 'practice' },
  { title: 'The server decides', body: 'Every request, its checks and each refusal are listed here.', view: 'safety', target: 'safety' },
];

const screens: Record<string, () => ReactElement> = {
  assistant: Assistant,
  day: Day,
  clients: Clients,
  plans: Plans,
  sending: Sending,
  practice: PracticeScreen,
  team: Team,
  safety: Safety,
};

export const InsuranceVoiceDemo = ({ today }: { today: string }) => {
  const [state, dispatch] = useReducer(reducer, today, initialState);
  const [practice, practise] = useReducer(practiceReducer, null);
  const [thinking, setThinking] = useState<string>();
  const [uiLang, setUiLang] = useState<UiLang>('en');
  const [readAloud, setReadAloud] = useState(false);
  const [openClientId, openClient] = useState('meera');
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const ask = useCallback((text: string, voice?: boolean) => {
    // One sentence at a time, so replies cannot arrive out of order.
    if (timer.current) return;
    setThinking(text);
    timer.current = setTimeout(() => {
      timer.current = undefined;
      setThinking(undefined);
      dispatch({ type: 'hear', text, voice });
    }, 600);
  }, []);

  const context = useMemo(
    () => ({
      state,
      dispatch,
      thinking,
      ask,
      uiLang,
      setUiLang,
      readAloud,
      setReadAloud,
      practice,
      practise,
      openClientId,
      openClient,
    }),
    [state, thinking, ask, uiLang, readAloud, practice, openClientId]
  );

  const openToday = state.tasks.filter(task => task.date === state.today && !task.done).length;
  const toSend =
    state.sends.filter(send => send.status === 'scheduled').length + (state.pending ? 1 : 0);

  const nav: DemoNavItem[] = [
    { id: 'assistant', label: 'Assistant', icon: 'mic' },
    { id: 'day', label: 'My day', icon: 'calendar', group: 'My work', badge: openToday },
    { id: 'clients', label: 'Clients', icon: 'users', group: 'My work' },
    { id: 'plans', label: 'Plans', icon: 'shield', group: 'My work' },
    { id: 'sending', label: 'Sending', icon: 'send', group: 'My work', badge: toSend },
    { id: 'practice', label: 'Sales practice', icon: 'chat', group: 'Get better' },
    { id: 'team', label: 'Team report', icon: 'chart', group: 'Oversight' },
    { id: 'safety', label: 'Safety', icon: 'lock', group: 'Oversight' },
  ];

  return (
    <AppContext.Provider value={context}>
      <DemoShell
        slug="insurance-voice-assistant"
        product="Voice Assistant"
        logo="mic"
        nav={nav}
        tour={tour}
        welcome={`You are signed in as ${AGENT}, an invented insurance agent. Voice and AI replies are simulated, and clients and plans are made up. This hackathon prototype is not an SBI Life product and is not connected with SBI Life.`}
        sidebarFooter={
          <>
            <p className={styles.strong}>{AGENT}</p>
            <p>Insurance agent (invented)</p>
            <p className={styles.disclaimer}>
              Not an SBI Life product and not connected with SBI Life.
            </p>
          </>
        }
        onReset={() => {
          clearTimeout(timer.current);
          timer.current = undefined;
          setThinking(undefined);
          setUiLang('en');
          setReadAloud(false);
          openClient('meera');
          practise({ type: 'leave' });
          window.speechSynthesis?.cancel();
          dispatch({ type: 'reset' });
        }}
      >
        {view => {
          const Screen = screens[view] ?? Assistant;

          return <Screen key={state.epoch} />;
        }}
      </DemoShell>
    </AppContext.Provider>
  );
};
