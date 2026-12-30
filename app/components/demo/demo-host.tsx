import { Link, useLocation, useNavigate } from '@remix-run/react';
import { useCallback } from 'react';
import { useTheme } from '~/components/theme-provider';
import { projectPath, getProject } from '~/data/projects';
import type { DemoSlug } from '~/data/demos';

/**
 * Everything the demos need from the site around them.
 *
 * The demo code also runs on growDhandha, a Next.js site for clients, which
 * copies these folders with its own scripts/sync-demos.mjs and supplies its own
 * version of this one file. Keep router, theme and site data out of every other
 * demo file, or that copy stops building.
 */
export const HostLink = Link;

/** The URL hash, and a way to change it that keeps Back working. */
export function useHostHash(): readonly [string, (hash: string) => void] {
  const { hash } = useLocation();
  const navigate = useNavigate();
  const push = useCallback(
    (next: string) => navigate(next, { preventScrollReset: true }),
    [navigate]
  );

  return [hash, push];
}

export function useHostTheme() {
  const { theme, toggleTheme } = useTheme();

  return { isDark: theme !== 'light', toggle: () => toggleTheme?.() };
}

export interface HostLinks {
  /** OKLCH hue the demo is tinted with. */
  hue: string;
  /** Where the visitor came from. */
  back: { to: string; label: string };
  /** What the site wants a convinced visitor to do next. */
  contact: { to: string; label: string; external?: boolean };
}

/** This site is read by recruiters: explain the work, then offer contact. */
export function hostLinks(slug: DemoSlug): HostLinks {
  return {
    hue: getProject(slug).hue,
    back: { to: projectPath(slug), label: 'Case study' },
    contact: { to: '/contact', label: 'Contact me' },
  };
}
