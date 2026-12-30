import { describe, expect, it } from 'vitest';
import {
  BATCH_CAP,
  BUDGET_BYTES,
  createWorld,
  resolveRange,
  rosterKey,
  runTool,
  startupCheck,
  tools,
} from './engine';
import { exchangeCode, grantConsent, s256, startAuthorisation } from './oauth';
import { ask, confirmClaim, samplePaths, suggestions } from './script';

const today = '2026-03-11';
const now = 1_000_000;
const world = () => createWorld(today);
const claim = { date: 'yesterday', hours: 2, reason: 'Workshop' };

describe('tools', () => {
  it('has twelve tools in four areas and none that approves or deletes', () => {
    expect(tools).toHaveLength(12);
    expect(new Set(tools.map(tool => tool.area)).size).toBe(4);
    expect(tools.some(tool => /approve|reject|delete/.test(tool.name))).toBe(false);
  });

  it('resolves relative dates from the organisation date', () => {
    expect(resolveRange(today, 'yesterday')).toEqual({ from: '2026-03-10', to: '2026-03-10' });
    expect(resolveRange(today, 'last_week')).toEqual({ from: '2026-03-02', to: '2026-03-08' });
    expect(resolveRange(today, 'this_week')).toEqual({ from: '2026-03-09', to: today });
    expect(resolveRange(today, 'soon')).toBeNull();
  });
});

describe('writes are dry runs', () => {
  it('writes nothing without confirm', () => {
    for (const confirm of [undefined, false, 'true']) {
      const step = runTool(world(), 'claims_submit', { ...claim, confirm }, now);
      expect(step.result.outcome).toBe('dry run');
      expect(step.world.claims).toHaveLength(5);
    }
  });

  it('writes once confirmed and audits it', () => {
    const step = runTool(world(), 'claims_submit', { ...claim, confirm: true }, now);
    expect(step.world.claims.at(-1)).toMatchObject({ id: 'CL-106', status: 'pending' });
    expect(step.world.audit.at(-1)).toMatchObject({ tool: 'claims_submit', outcome: 'written' });
  });

  it('refuses a future date and impossible hours', () => {
    const future = runTool(world(), 'claims_submit', { ...claim, date: '2027-01-01' }, now);
    const long = runTool(world(), 'claims_submit', { ...claim, hours: 30 }, now);
    expect([future.result.outcome, long.result.outcome]).toEqual(['refused', 'refused']);
  });
});

describe('screenshot rails', () => {
  it('refuses a fetch with no explicit paths', () => {
    for (const paths of [undefined, [], '  ']) {
      expect(runTool(world(), 'shots_fetch', { paths }, now).result.outcome).toBe('refused');
    }
  });

  it('caps the batch and names what was skipped', () => {
    const { result, world: next } = runTool(
      world(),
      'shots_fetch',
      { paths: samplePaths(today) },
      now
    );
    expect(result.images).toHaveLength(BATCH_CAP);
    expect(result.data.skipped).toHaveLength(14 - BATCH_CAP);
    expect(result.data.size).toBe('thumbnail');
    expect(next.audit.at(-1)?.paths).toHaveLength(BATCH_CAP);
  });

  it('stops full-size batches inside the response budget', () => {
    const paths = samplePaths(today).slice(0, 8);
    const { result } = runTool(world(), 'shots_fetch', { paths, size: 'full' }, now);
    const sent = result.images!.reduce((sum, image) => sum + image.bytes, 0);
    const skipped = result.data.skipped as { path: string; reason: string }[];

    expect(sent).toBeLessThanOrEqual(BUDGET_BYTES);
    expect(skipped.length).toBeGreaterThan(0);
    expect(skipped.every(item => item.reason.includes('3.5 MB'))).toBe(true);
    expect(result.images!.length + skipped.length).toBe(8);
  });

  it('does not return another team to a team lead', () => {
    const paths = ['shots/kwame/2026-03-10/1300.webp'];
    const { result } = runTool(world(), 'shots_fetch', { paths }, now, 'ines');
    expect(result.images).toHaveLength(0);
  });
});

describe('member list cache', () => {
  it('hits within 90 seconds, per caller', () => {
    const first = runTool(world(), 'people_list', {}, now);
    const second = runTool(first.world, 'people_list', {}, now + 89_000);
    const lead = runTool(second.world, 'people_list', {}, now + 89_000, 'ines');
    const later = runTool(lead.world, 'people_list', {}, now + 91_000);

    expect([first, second, lead, later].map(step => step.result.cache)).toEqual([
      'miss',
      'hit',
      'miss',
      'miss',
    ]);
    expect(lead.result.data.total).toBe(4);
    expect(first.result.data.total).toBe(10);
    expect(Object.keys(lead.world.keys)).toContain(rosterKey('ines'));
  });
});

describe('start-up check', () => {
  it('aborts only on unsafe combinations', () => {
    const safe = { serverless: true, durableStore: true, production: true, fixedUrl: true };
    expect(startupCheck(safe)).toEqual([]);
    expect(startupCheck({ ...safe, durableStore: false, fixedUrl: false })).toHaveLength(2);
    expect(startupCheck({ ...safe, serverless: false, durableStore: false })).toEqual([]);
  });
});

describe('oauth', () => {
  it('matches the RFC 7636 S256 example', async () => {
    expect(await s256('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk')).toBe(
      'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM'
    );
  });

  it('lets a code be redeemed only once', () => {
    const started = startAuthorisation(world(), 't1', 'challenge', now);
    const granted = grantConsent(started, 't1', 'c1', now);
    const request = { code: 'c1', challenge: 'challenge', token: 'a', refresh: 'r' };
    const first = exchangeCode(granted.world, request, now);
    const second = exchangeCode(first.world, request, now);

    expect(first.ok).toBe(true);
    expect(second.ok).toBe(false);
    expect(second.error).toContain('invalid_grant');
  });

  it('rejects a wrong verifier and an expired code', () => {
    const granted = grantConsent(
      startAuthorisation(world(), 't1', 'challenge', now),
      't1',
      'c1',
      now
    ).world;
    const request = { code: 'c1', challenge: 'other', token: 'a', refresh: 'r' };

    expect(exchangeCode(granted, request, now).ok).toBe(false);
    expect(exchangeCode(granted, { ...request, challenge: 'challenge' }, now + 601_000).ok).toBe(
      false
    );
  });
});

describe('scripted assistant', () => {
  it('answers every suggested question', () => {
    for (const question of suggestions) {
      expect(ask(world(), question, now).reply.fallback).toBeUndefined();
    }
  });

  it('previews a claim, then submits it on confirm', () => {
    const asked = ask(world(), suggestions[1], now);
    expect(asked.world.claims).toHaveLength(5);
    expect(asked.reply.confirm).toMatchObject({ hours: 2, date: 'yesterday' });

    const done = confirmClaim(asked.world, asked.reply.confirm!, now);
    expect(done.world.claims).toHaveLength(6);
    expect(done.world.audit.map(entry => entry.outcome)).toEqual(['dry run', 'written']);
  });

  it('says what it can do when it does not understand', () => {
    const { reply } = ask(world(), 'What is the weather like?', now);
    expect(reply.fallback).toBe(true);
    expect(reply.calls).toHaveLength(0);
  });
});
