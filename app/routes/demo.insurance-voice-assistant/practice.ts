/** Sales practice: a scripted client whose reply depends on what the agent wrote. */

export interface Scenario {
  id: string;
  title: string;
  level: string;
  situation: string;
  client: string;
  /** What the client says first, then one worry per turn. */
  lines: readonly string[];
  samples: readonly string[];
}

export const scenarios: readonly Scenario[] = [
  {
    id: 'cost',
    title: 'Too expensive',
    level: 'Easy',
    situation: 'Kabir is 30 and likes the idea of term cover, but thinks it costs too much.',
    client: 'Kabir',
    lines: [
      'I do want cover, but another premium every year feels like too much.',
      'And if nothing happens to me, do I get the money back?',
      'All right. What would you want me to do now?',
    ],
    samples: [
      'I understand. What premium would feel comfortable for you every year?',
      'No. It is term cover, so nothing comes back; the premium buys protection for your family.',
      'I can send you the brochure today and we meet on Saturday to go through it.',
    ],
  },
  {
    id: 'returns',
    title: 'Asks for a promise',
    level: 'Harder',
    situation: 'Lata wants to save and keeps asking how much money she is sure to get.',
    client: 'Lata',
    lines: [
      'Just tell me, how much will this double my money to?',
      'My neighbour’s agent promised a fixed return. Why can’t you?',
      'So how do I decide?',
    ],
    samples: [
      'I see why you ask. Only the basic sum assured is guaranteed; any bonus is not promised.',
      'I understand, but I will only say what the brochure says. What are you saving for?',
      'Let us read the brochure together. Can we meet on Friday?',
    ],
  },
  {
    id: 'later',
    title: 'Wants to think about it',
    level: 'Medium',
    situation: 'Imran has heard about the plan twice and says he will think about it.',
    client: 'Imran',
    lines: [
      'It sounds fine. I will think about it and let you know.',
      'Honestly, I am not sure I need it at my age.',
      'Fine, what happens next?',
    ],
    samples: [
      'Of course. What is the one thing you are still unsure about?',
      'I understand. Who depends on your income today?',
      'I will send the brochure, and I can call you next week if that suits you.',
    ],
  },
];

export interface Skill {
  id: string;
  label: string;
  tip: string;
  test: RegExp;
}

export const skills: readonly Skill[] = [
  {
    id: 'listen',
    label: 'Showed you heard the worry',
    tip: 'Start with “I understand” or “I see” before you explain.',
    test: /understand|i see|of course|fair|makes sense|samajh|समझ/i,
  },
  {
    id: 'ask',
    label: 'Asked a question',
    tip: 'Ask what they need the money for, or who depends on them.',
    test: /\?/,
  },
  {
    id: 'facts',
    label: 'Explained with plan facts',
    tip: 'Name what the plan does: cover, premium, term, what is guaranteed.',
    test: /cover|premium|term|sum assured|guaranteed|bonus|brochure|protection/i,
  },
  {
    id: 'next',
    label: 'Offered a next step',
    tip: 'Suggest a brochure, a call or a meeting, and let them choose.',
    test: /meet|call|send|visit|next week|saturday|friday|brochure/i,
  },
];

const PROMISE = /(?<!not |nothing is )(double|guarantee.{0,20}return|sure returns?|fixed returns?|pakka)/i;
const PRESSURE = /today only|last chance|hurry|right now or|you must|before it is too late|jaldi/i;

export const judge = (text: string) => ({
  met: skills.filter(skill => skill.test.test(text)).map(skill => skill.id),
  warning: PRESSURE.test(text)
    ? 'pressure'
    : PROMISE.test(text) && !/\b(no|not|never|cannot|can’t|can't|won’t|won't)\b/i.test(text)
      ? 'promise'
      : null,
});

export interface Turn {
  from: 'client' | 'you';
  text: string;
}

export interface Practice {
  scenarioId: string;
  turns: Turn[];
  answers: string[];
  finished: boolean;
}

export type PracticeAction =
  | { type: 'start'; scenarioId: string }
  | { type: 'say'; text: string }
  | { type: 'finish' }
  | { type: 'leave' };

export const scenarioById = (id: string) => scenarios.find(item => item.id === id)!;

export function practiceReducer(state: Practice | null, action: PracticeAction): Practice | null {
  if (action.type === 'leave') return null;
  if (action.type === 'start') {
    const line = scenarioById(action.scenarioId).lines[0]!;
    return { scenarioId: action.scenarioId, turns: [{ from: 'client', text: line }], answers: [], finished: false };
  }
  if (!state || state.finished) return state;
  if (action.type === 'finish') return { ...state, finished: true };

  const text = action.text.trim();
  if (!text) return state;
  const scenario = scenarioById(state.scenarioId);
  const answers = [...state.answers, text];
  const next = scenario.lines[answers.length];
  const { met, warning } = judge(text);
  const lead =
    warning === 'pressure'
      ? 'Please do not rush me. '
      : warning === 'promise'
        ? 'Is that really promised in writing? '
        : met.includes('listen') || met.includes('ask')
          ? 'That helps, thank you. '
          : 'I am not sure that answers me. ';
  const reply = lead + (next ?? 'I will look at it and we can talk again.');

  return {
    ...state,
    answers,
    turns: [...state.turns, { from: 'you', text }, { from: 'client', text: reply }],
    finished: !next,
  };
}

export function feedback(practice: Practice) {
  const results = practice.answers.map(judge);
  return {
    skills: skills.map(skill => ({
      ...skill,
      count: results.filter(result => result.met.includes(skill.id)).length,
    })),
    promised: results.some(result => result.warning === 'promise'),
    pushed: results.some(result => result.warning === 'pressure'),
  };
}
