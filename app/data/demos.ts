import type { ProjectSlug } from './projects';

export interface DemoLink {
  readonly href: string;
  readonly label: string;
}

/** Projects with a sandbox demo hosted on this site, under /demo/<slug>. */
export const hostedDemos = [
  'personal-vault',
  'insurance-voice-assistant',
  'analytics-mcp-server',
  'careerpilot-ai',
  'kundli-predict',
] as const satisfies readonly ProjectSlug[];

export type DemoSlug = (typeof hostedDemos)[number];

export const demoPath = (slug: DemoSlug) => `/demo/${slug}`;

/**
 * Where a visitor can try a project. Mera Monitor belongs to my employer, who
 * already publishes an official demo, so that one is linked, never rebuilt.
 */
export function getDemo(slug: ProjectSlug): DemoLink | undefined {
  if (slug === 'mera-monitor') {
    return { href: 'https://mera.work/interactive-demo/', label: 'Try the official demo' };
  }

  const hosted = hostedDemos.find(entry => entry === slug);

  return hosted && { href: demoPath(hosted), label: 'Try the live demo' };
}
