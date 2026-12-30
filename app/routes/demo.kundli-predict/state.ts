import { SAMPLE_CHARTS } from './generated';
import type { Lang, Profile } from './types';

export interface Message {
  id: number;
  question: string;
  answer: string[];
  topic: string;
}

export type ChartStyle = 'north' | 'south';

export interface State {
  profiles: Profile[];
  activeId: string;
  lang: Lang;
  chartStyle: ChartStyle;
  history: Record<string, Message[]>;
  groomId: string;
  brideId: string;
  /** How many profiles have been added, so ids never repeat after a removal. */
  added: number;
}

export type Action =
  | { type: 'reset' }
  | { type: 'select'; id: string }
  | { type: 'add'; profile: Pick<Profile, 'name' | 'gender' | 'birth' | 'place'> }
  | { type: 'remove'; id: string }
  | { type: 'lang'; lang: Lang }
  | { type: 'chartStyle'; style: ChartStyle }
  | { type: 'answer'; profileId: string; message: Omit<Message, 'id'> }
  | { type: 'clearHistory'; profileId: string }
  | { type: 'match'; groomId?: string; brideId?: string };

export const initialState = (): State => ({
  profiles: SAMPLE_CHARTS.map(chart => ({
    id: chart.id,
    name: chart.name,
    gender: chart.gender === 'female' ? 'female' : 'male',
    birth: chart.birth,
    place: chart.place,
    chartId: chart.id,
    borrowed: false,
  })),
  activeId: SAMPLE_CHARTS[0]!.id,
  lang: 'en',
  chartStyle: 'north',
  history: {},
  groomId: SAMPLE_CHARTS[0]!.id,
  brideId: SAMPLE_CHARTS[1]!.id,
  added: 0,
});

export function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'reset':
      return initialState();
    case 'select':
      return { ...state, activeId: action.id };
    case 'add': {
      const added = state.added + 1;
      const profile: Profile = {
        ...action.profile,
        id: `added-${added}`,
        chartId: SAMPLE_CHARTS[(added - 1) % SAMPLE_CHARTS.length]!.id,
        borrowed: true,
      };

      return {
        ...state,
        added,
        activeId: profile.id,
        profiles: [...state.profiles, profile],
      };
    }
    case 'remove': {
      // There is always one profile left to show.
      if (state.profiles.length < 2) return state;
      const profiles = state.profiles.filter(profile => profile.id !== action.id);
      const fallback = profiles[0]!.id;
      const keep = (id: string) => (id === action.id ? fallback : id);
      const history = { ...state.history };
      delete history[action.id];

      return {
        ...state,
        profiles,
        history,
        activeId: keep(state.activeId),
        groomId: keep(state.groomId),
        brideId: keep(state.brideId),
      };
    }
    case 'lang':
      return { ...state, lang: action.lang };
    case 'chartStyle':
      return { ...state, chartStyle: action.style };
    case 'answer': {
      const previous = state.history[action.profileId] ?? [];
      const message = { ...action.message, id: previous.length + 1 };

      return {
        ...state,
        history: { ...state.history, [action.profileId]: [...previous, message] },
      };
    }
    case 'clearHistory':
      return { ...state, history: { ...state.history, [action.profileId]: [] } };
    case 'match':
      return {
        ...state,
        groomId: action.groomId ?? state.groomId,
        brideId: action.brideId ?? state.brideId,
      };
  }
}
