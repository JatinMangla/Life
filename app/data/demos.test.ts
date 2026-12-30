import { describe, expect, it } from 'vitest';
import { demoPath, getDemo, hostedDemos } from './demos';

describe('demos', () => {
  it('has a route for every hosted demo', () => {
    const routes = Object.keys(import.meta.glob('../routes/demo.*/route.tsx'));

    expect(routes.sort()).toEqual(
      hostedDemos.map(slug => `../routes/demo.${slug}/route.tsx`).sort()
    );
  });

  it('links the employer’s own demo rather than hosting a copy', () => {
    expect(getDemo('mera-monitor')?.href).toBe('https://mera.work/interactive-demo/');
  });

  it('offers nothing for a project without a demo', () => {
    expect(getDemo('screen-coach')).toBeUndefined();
  });

  it('points hosted demos at this site', () => {
    expect(getDemo('kundli-predict')?.href).toBe(demoPath('kundli-predict'));
  });

  it('keeps the anonymised demo anonymous', () => {
    // Same rule as the case study: nothing may name the product behind it.
    const sources = import.meta.glob('../routes/demo.analytics-mcp-server/**/*', {
      query: '?raw',
      import: 'default',
      eager: true,
    });

    expect(Object.keys(sources).length).toBeGreaterThan(0);
    expect(JSON.stringify(sources).toLowerCase()).not.toMatch(/mera|aapna/);
  });

  it('keeps server-only packages out of the demo helpers', async () => {
    // utils/demo-route.ts reaches the browser through its meta function; an
    // @remix-run/node import there crashed every demo with "process is not
    // defined" while the server-rendered HTML still looked fine.
    const source = await import('../utils/demo-route.ts?raw');

    expect(source.default).not.toMatch(/from '@remix-run\/node'/);
  });
});
