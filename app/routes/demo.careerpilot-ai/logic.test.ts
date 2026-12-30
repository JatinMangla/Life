import { describe, expect, it } from 'vitest';
import { seedJobs } from './data';
import { counts, initialState, nextAction, reducer, resumeScores, weekly } from './logic';
import type { State } from './logic';
import { buildMaterials, buildPlan, interviewQuestions, scoreAnswer } from './writing';

const today = '2026-06-15';
const job = seedJobs[0]!;

function approved(): State {
  let state = initialState(today);
  const plan = buildPlan(job, state.profile);
  state = reducer(state, { type: 'plan', jobId: job.id, plan });
  const materials = buildMaterials(job, state.profile, plan, state.drafts[job.id]!.accepted, '');
  state = reducer(state, { type: 'draft', jobId: job.id, patch: { materials } });
  return reducer(state, { type: 'approve', jobId: job.id });
}

describe('applications', () => {
  it('adds an approved draft as ready, never as submitted', () => {
    const state = approved();

    expect(state.applications.find(app => app.jobId === job.id)?.stage).toBe('ready');
    expect(counts(state).submitted).toBe(counts(initialState(today)).submitted);
    expect(state.drafts).toEqual({});
  });

  it('counts a submission only after the visitor confirms it', () => {
    let state = reducer(approved(), { type: 'stage', id: job.id, stage: 'opened' });
    const before = counts(state).submitted;
    state = reducer(state, { type: 'stage', id: job.id, stage: 'submitted' });

    expect(counts(state).submitted).toBe(before + 1);
    expect(weekly(state).at(-1)!.sent).toBe(weekly(approved()).at(-1)!.sent + 1);
  });

  it('brings a reply for the newest submission on inbox sync', () => {
    let state = reducer(approved(), { type: 'stage', id: job.id, stage: 'submitted' });
    state = reducer(state, { type: 'syncMail' });

    expect(state.mail[0]!.company).toBe(job.company);
  });

  it('puts confirming opened applications before sending ready ones', () => {
    expect(nextAction(initialState(today)).headline).toBe('Confirm 1 opened application');
  });
});

describe('writing', () => {
  it('does not claim a skill the visitor has not described', () => {
    const state = initialState(today);
    const plan = buildPlan(job, state.profile);
    const without = buildMaterials(job, state.profile, plan, {}, '  ');
    const withClaim = buildMaterials(job, state.profile, plan, {}, 'Led a small squad.');

    expect(without.highlights).toBe('');
    expect(withClaim.highlights).toContain('Led a small squad.');
    expect(withClaim.letter).toContain(job.company);
  });

  it('scores a specific answer above a vague one', () => {
    const question = interviewQuestions(job)[1]!;
    const vague = scoreAnswer(question, 'We did some things.');
    const specific = scoreAnswer(
      question,
      'I built a React component library for our team. I wrote the date picker and table, tested them with screen reader users and documented each one, so three teams shipped pages 30% faster and support tickets fell.'
    );

    expect(specific.score).toBeGreaterThan(vague.score + 30);
    expect(vague.followUp).toContain('more detail');
  });
});

describe('resume review', () => {
  it('raises the score when a rewrite is accepted and restores it on undo', () => {
    const start = initialState(today);
    const accepted = reducer(start, { type: 'review', id: 'f1', verdict: 'accepted' });

    expect(resumeScores(accepted).overall).toBeGreaterThan(resumeScores(start).overall);
    expect(resumeScores(reducer(accepted, { type: 'review', id: 'f1' }))).toEqual(
      resumeScores(start)
    );
  });
});
