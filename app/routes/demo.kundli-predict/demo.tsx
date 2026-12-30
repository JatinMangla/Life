import { useReducer, useState } from 'react';
import type { ReactElement } from 'react';
import { DemoShell } from '~/components/demo';
import type { DemoNavItem, TourStep } from '~/components/demo';
import { Calendar } from './calendar';
import { Dasha, Transits } from './dasha-transits';
import { label } from './i18n';
import { Kundli } from './kundli';
import { Ask, Match } from './match-ask';
import { Profiles } from './profiles';
import { Settings } from './settings';
import { KundliContext } from './shared';
import { initialState, reducer } from './state';
import type { State } from './state';

const tour: readonly TourStep[] = [
  {
    title: 'Everything in one menu',
    body: 'Profiles, the birth chart, dashas, transits, the panchang calendar, matching and questions.',
    view: 'profiles',
    target: 'nav',
  },
  {
    title: 'Saved profiles',
    body: 'Three fictional people. Each card shows how today sits with their chart and which dasha they are in.',
    view: 'profiles',
    target: 'profiles',
  },
  {
    title: 'The birth chart',
    body: 'A real computed chart, in North or South Indian style. Select any house or planet.',
    view: 'kundli',
    target: 'chart',
  },
  {
    title: 'Plain explanations',
    body: 'What you selected is explained from its sign, house, dignity and lord.',
    view: 'kundli',
    target: 'explain',
  },
  {
    title: 'Where you are in time',
    body: 'The running mahadasha, antardasha and pratyantardasha, with the full 120-year timeline below.',
    view: 'dasha',
    target: 'running',
  },
  {
    title: 'A personal panchang',
    body: 'Tithi and festivals for each day, marked by how it suits the selected profile.',
    view: 'calendar',
    target: 'month',
  },
  {
    title: 'Kundli matching',
    body: 'A score out of 36 broken into eight kootas, with cancelled doshas shown as cancelled.',
    view: 'match',
    target: 'score',
  },
  {
    title: 'Ask a question',
    body: 'Replies cite the placements in the chart. In this demo they are simulated.',
    view: 'ask',
    target: 'ask',
  },
];

const screens: Record<string, () => ReactElement> = {
  profiles: Profiles,
  kundli: Kundli,
  dasha: Dasha,
  transits: Transits,
  calendar: Calendar,
  match: Match,
  ask: Ask,
  settings: Settings,
};

const nav = (state: State): DemoNavItem[] => [
  {
    id: 'profiles',
    label: label(state.lang, 'profiles'),
    icon: 'users',
    badge: state.profiles.length,
  },
  { id: 'kundli', label: label(state.lang, 'kundli'), icon: 'grid' },
  { id: 'dasha', label: label(state.lang, 'dasha'), icon: 'clock' },
  { id: 'transits', label: label(state.lang, 'transits'), icon: 'activity' },
  { id: 'calendar', label: label(state.lang, 'calendar'), icon: 'calendar' },
  { id: 'match', label: label(state.lang, 'match'), icon: 'heart' },
  { id: 'ask', label: label(state.lang, 'ask'), icon: 'chat' },
  { id: 'settings', label: label(state.lang, 'settings'), icon: 'settings' },
];

export const KundliDemo = ({ today }: { today: string }) => {
  const [state, dispatch] = useReducer(reducer, undefined, initialState);
  // Screens keep their own selections; a new key after Reset drops those too.
  const [generation, setGeneration] = useState(0);

  return (
    <KundliContext.Provider value={{ state, dispatch, today }}>
      <DemoShell
        slug="kundli-predict"
        product="Kundli Predict"
        logo="star"
        nav={nav(state)}
        tour={tour}
        welcome="You are looking at three fictional birth profiles. Their charts were computed by the real engine; AI readings are simulated."
        onReset={() => {
          dispatch({ type: 'reset' });
          setGeneration(value => value + 1);
        }}
      >
        {view => {
          const Screen = screens[view] ?? Profiles;
          return <Screen key={generation} />;
        }}
      </DemoShell>
    </KundliContext.Provider>
  );
};
