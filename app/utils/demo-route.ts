import { demoPath } from '~/data/demos';
import type { DemoSlug } from '~/data/demos';
import { getProject, projectOgImage } from '~/data/projects';
import config from '~/config.json';
import { baseMeta } from './meta';

/**
 * Demo data is dated relative to today so it never looks stale. The date comes
 * from the server because computing it during render would differ between the
 * server and the browser and break hydration.
 *
 * A plain object, not `json()`: this file also runs in the browser, and
 * importing @remix-run/node there crashes the page.
 */
export const demoLoader = () => ({ today: new Date().toISOString().slice(0, 10) });

export function demoMeta(slug: DemoSlug) {
  const { shortTitle } = getProject(slug);

  return [
    // Opened from the site's own buttons. The case study is the page to find in
    // a search, not a sandbox full of sample data.
    { name: 'robots', content: 'noindex' },
    ...baseMeta({
      title: `${shortTitle} interactive demo`,
      description: `Click through ${shortTitle} with sample data. No sign-up, and nothing you do leaves your browser.`,
      path: demoPath(slug),
      ogImage: new URL(projectOgImage(slug), config.url).href,
      ogImageAlt: `${shortTitle} — interactive demo`,
    }),
  ];
}
