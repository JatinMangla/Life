import { describe, expect, it } from 'vitest';
import { addDays } from '~/utils/demo';
import { detectLang, hear, initialState, parseWhen, reducer } from './engine';
import type { State } from './engine';

const today = '2026-12-30';
const run = (...sentences: string[]) =>
  sentences.reduce<State>((state, text) => hear(state, text), initialState(today));
const last = (state: State) => state.chat[state.chat.length - 1]!;

describe('understanding', () => {
  it('tells the three languages apart', () => {
    expect(detectLang('Which plan suits her?')).toBe('en');
    expect(detectLang('Usko kal shaam 5 baje call karna hai')).toBe('hing');
    expect(detectLang('उन्हें ब्रोशर भेज दो')).toBe('hi');
  });

  it('reads days and times', () => {
    expect(parseWhen('kal shaam 5 baje', today)).toEqual({ date: '2026-12-31', time: 17 * 60 });
    expect(parseWhen('today at 9 am', today)).toEqual({ date: today, time: 9 * 60 });
    expect(parseWhen('कल शाम 5 बजे', today)).toEqual({ date: '2026-12-31', time: 17 * 60 });
  });
});

const stories = {
  English: [
    'I met a new client Hira today, age 27, wants life insurance',
    'Which plan suits her?',
    'Call her tomorrow at 5 pm',
    'Send her the brochure',
  ],
  Hinglish: [
    'Aaj main naye client Hira se mili, age 27, life insurance chahiye',
    'Uske liye kaunsa plan sahi hai?',
    'Usko kal shaam 5 baje call karna hai',
    'Usko brochure bhej do',
  ],
  Hindi: [
    'आज मैं नई क्लाइंट हीरा से मिली, उम्र 27, जीवन बीमा चाहिए',
    'उनके लिए कौन सा प्लान ठीक है?',
    'उन्हें कल शाम 5 बजे कॉल करना है',
    'उन्हें ब्रोशर भेज दो',
  ],
};

describe.each(Object.entries(stories))('the main story in %s', (_, story) => {
  it('saves, suggests, reminds and waits for consent and a yes', () => {
    let state = run(...story);
    const client = state.clients.find(item => item.name === 'Hira')!;

    expect(client).toMatchObject({ age: 27, goal: 'life', suggested: 'term', consent: false });
    expect(state.tasks).toContainEqual(
      expect.objectContaining({ clientId: client.id, date: addDays(today, 1), time: 17 * 60 })
    );
    expect(state.pending).toMatchObject({ clientId: client.id, planId: 'term', channel: 'Email' });

    state = reducer(state, { type: 'confirm' });
    expect(last(state).trail?.outcome).toBe('asked');
    expect(state.sends).toHaveLength(2);

    state = reducer(reducer(state, { type: 'consent', clientId: client.id }), { type: 'confirm' });
    expect(state.sends[0]).toMatchObject({ clientId: client.id, status: 'sent' });
    expect(state.pending).toBeUndefined();
  });
});

describe('refusals', () => {
  it('saves nothing for a time that has passed', () => {
    const state = run('Remind me to call Meera today at 9 am');

    expect(last(state).trail?.outcome).toBe('refused');
    expect(state.tasks).toHaveLength(3);
  });

  it('keeps another agent’s client closed', () => {
    for (const text of ['Send Devraj the brochure', 'देवराज को कल 10 बजे कॉल करना है']) {
      const state = run(text);

      expect(last(state).trail?.outcome).toBe('refused');
      expect(state.pending).toBeUndefined();
    }
  });

  it('will not write pressure selling', () => {
    expect(last(run('Tell Meera it is her last chance')).trail?.outcome).toBe('refused');
  });

  it('never promises a return', () => {
    expect(last(run('Tell Meera we guarantee double money returns')).trail?.outcome).toBe('refused');
  });

  it('will not move a send into the past', () => {
    const state = reducer(initialState(today), {
      type: 'move-send',
      sendId: 's1',
      date: today,
      time: 600,
    });

    expect(state.log[0]?.outcome).toBe('refused');
    expect(state.sends[0]?.date).toBe(addDays(today, 1));
  });
});

describe('missing details', () => {
  it('asks for a time and takes the short answer', () => {
    const state = run('Remind me to call Meera tomorrow', '4 pm');

    expect(state.tasks[state.tasks.length - 1]).toMatchObject({ clientId: 'meera', time: 16 * 60 });
  });

  it('is honest about what it does not understand', () => {
    expect(last(run('Book me a flight')).text).toMatch(/I did not understand/);
  });
});
