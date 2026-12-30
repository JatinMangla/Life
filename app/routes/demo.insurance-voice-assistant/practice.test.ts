import { describe, expect, it } from 'vitest';
import { feedback, judge, practiceReducer, scenarios } from './practice';

const play = (...answers: string[]) =>
  answers.reduce(
    (state, text) => practiceReducer(state, { type: 'say', text }),
    practiceReducer(null, { type: 'start', scenarioId: 'cost' })
  )!;

describe('sales practice', () => {
  it('flags pressure and promises, but not an honest refusal to promise', () => {
    expect(judge('Buy today only').warning).toBe('pressure');
    expect(judge('It will double your money').warning).toBe('promise');
    expect(judge('I cannot promise a fixed return').warning).toBeNull();
  });

  it('answers differently depending on what was said, and ends after three turns', () => {
    const pushed = play('You must buy it, hurry');
    const listened = play('I understand. What can you spend?');

    expect(pushed.turns[2]!.text).toMatch(/do not rush me/);
    expect(listened.turns[2]!.text).toMatch(/That helps/);
    expect(play(...scenarios[0]!.samples).finished).toBe(true);
  });

  it('counts each skill over the whole talk', () => {
    const result = feedback(play(...scenarios[0]!.samples));

    expect(result.skills.every(skill => skill.count > 0)).toBe(true);
    expect(result.promised).toBe(false);
  });
});
