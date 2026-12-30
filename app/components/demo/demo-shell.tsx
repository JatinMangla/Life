import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useHydrated } from '~/hooks/useHydrated';
import type { DemoSlug } from '~/data/demos';
import { cssProps } from '~/utils/style';
import { HostLink, hostLinks, useHostHash, useHostTheme } from './demo-host';
import { DemoIcon } from './demo-icon';
import type { DemoIconName } from './demo-icon';
import { DemoButton, DemoContext } from './demo-kit';
import { DemoTour } from './demo-tour';
import type { TourStep } from './demo-tour';
import styles from './demo-shell.module.css';

export type { TourStep } from './demo-tour';

export interface DemoNavItem {
  id: string;
  label: string;
  icon: DemoIconName;
  /** Small heading above the first item of each group. */
  group?: string;
  badge?: number;
}

export interface DemoShellProps {
  slug: DemoSlug;
  /** Product name in the sidebar. */
  product: string;
  /** Shown in the sidebar's logo tile. */
  logo?: DemoIconName;
  /** The first item is the start screen. */
  nav: readonly DemoNavItem[];
  tour: readonly TourStep[];
  /** One or two sentences: who the visitor is signed in as, and what is simulated. */
  welcome: string;
  /** Extra sidebar content under the navigation, e.g. the signed-in user. */
  sidebarFooter?: ReactNode;
  /** Restores the sample data. The shell then returns to the first screen. */
  onReset?: () => void;
  children: (view: string) => ReactNode;
}

const welcomeKey = (slug: string) => `demo-welcome:${slug}`;

/**
 * Frame around every sandbox demo: top bar, sidebar, welcome dialog and tour.
 *
 * The current screen lives in the URL hash (`#/jobs`), so Back works and a
 * screen can be linked to, without re-running loaders on every click. Keep a
 * demo's state above `children`, or it resets when the visitor changes screen.
 */
export const DemoShell = ({
  slug,
  product,
  logo = 'sparkles',
  nav,
  tour,
  welcome,
  sidebarFooter,
  onReset,
  children,
}: DemoShellProps) => {
  const [hash, pushHash] = useHostHash();
  const isHydrated = useHydrated();
  const { isDark, toggle: toggleTheme } = useHostTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [step, setStep] = useState<number>();
  const [message, setMessage] = useState('');
  const welcomeRef = useRef<HTMLDialogElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  // The server never receives the hash, so the first client render has to
  // match its start screen; a deep link switches right after hydration.
  const requested = isHydrated ? hash.replace(/^#\/?/, '') : '';
  const view = nav.some(item => item.id === requested) ? requested : nav[0]!.id;
  const { hue, back, contact } = hostLinks(slug);

  const go = useCallback(
    (id: string) => {
      pushHash(`#/${id}`);
      setMenuOpen(false);
    },
    [pushHash]
  );

  const context = useMemo(() => ({ go, toast: setMessage }), [go]);

  useEffect(() => {
    contentRef.current?.scrollTo(0, 0);
  }, [view]);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(''), 4000);

    return () => clearTimeout(timer);
  }, [message]);

  useEffect(() => {
    // Storage throws when the browser blocks it; then the welcome just shows.
    try {
      if (sessionStorage.getItem(welcomeKey(slug))) return;
    } catch {
      // Fall through to showing it.
    }

    const dialog = welcomeRef.current;
    if (!dialog?.open) dialog?.showModal();
  }, [slug]);

  useEffect(() => {
    if (!menuOpen) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [menuOpen]);

  const rememberWelcome = () => {
    try {
      sessionStorage.setItem(welcomeKey(slug), 'seen');
    } catch {
      // Not remembered; harmless.
    }
  };

  const startTour = () => {
    welcomeRef.current?.close();
    setMenuOpen(false);
    setStep(0);
  };

  return (
    <DemoContext.Provider value={context}>
      <div className={styles.shell} style={cssProps({ hue })} data-demo={slug}>
        <div className={styles.bar}>
          <HostLink
            to={back.to}
            className={styles.barBack}
            aria-label={`${back.label}: leave the ${product} demo`}
          >
            <DemoIcon name="back" size={16} />
            <span className={styles.wide}>{back.label}</span>
          </HostLink>
          <p className={styles.barTitle}>
            <span className={styles.live} />
            <span className={styles.wide}>Interactive demo</span>
            <span className={styles.narrow}>Demo</span>
            <span className={styles.barNote}>Sample data, nothing leaves your browser</span>
          </p>
          {!!onReset && (
            <DemoButton
              variant="ghost"
              icon="refresh"
              aria-label="Reset demo"
              onClick={() => {
                onReset();
                go(nav[0]!.id);
                setMessage('Demo reset to its sample data.');
              }}
            />
          )}
          <DemoButton
            variant="ghost"
            icon={isDark ? 'sun' : 'moon'}
            aria-label="Toggle theme"
            onClick={toggleTheme}
          />
          <DemoButton variant="primary" aria-label="Take the tour" onClick={startTour}>
            <span className={styles.wide}>Take the tour</span>
            <span className={styles.narrow}>Tour</span>
          </DemoButton>
          {contact.external ? (
            <a
              href={contact.to}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.contact}
              aria-label={contact.label}
              data-cta="demo"
            >
              <DemoIcon name="chat" size={16} />
              <span className={styles.wide}>{contact.label}</span>
            </a>
          ) : (
            <HostLink to={contact.to} className={styles.contact} aria-label={contact.label}>
              <DemoIcon name="chat" size={16} />
              <span className={styles.wide}>{contact.label}</span>
            </HostLink>
          )}
        </div>

        <div className={styles.body}>
          {menuOpen && (
            <button
              type="button"
              className={styles.scrim}
              aria-label="Close menu"
              onClick={() => setMenuOpen(false)}
            />
          )}
          <aside id="demo-menu" className={styles.sidebar} data-open={menuOpen}>
            <p className={styles.brand}>
              <span className={styles.logo}>
                <DemoIcon name={logo} />
              </span>
              {product}
            </p>
            <nav aria-label={product} className={styles.nav} data-tour="nav">
              {nav.map((item, index) => (
                <div key={item.id}>
                  {!!item.group && item.group !== nav[index - 1]?.group && (
                    <p className={styles.group}>{item.group}</p>
                  )}
                  <a
                    href={`#/${item.id}`}
                    className={styles.navItem}
                    aria-current={item.id === view ? 'page' : undefined}
                    onClick={event => {
                      event.preventDefault();
                      go(item.id);
                    }}
                  >
                    <DemoIcon name={item.icon} />
                    <span className={styles.navLabel}>{item.label}</span>
                    {!!item.badge && <span className={styles.navBadge}>{item.badge}</span>}
                  </a>
                </div>
              ))}
            </nav>
            {!!sidebarFooter && <div className={styles.sidebarFooter}>{sidebarFooter}</div>}
          </aside>

          <div
            ref={contentRef}
            className={styles.content}
            role="region"
            aria-label={`${product} screen`}
            // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- scrollable region
            tabIndex={0}
          >
            <div className={styles.mobileBar}>
              <DemoButton
                icon="menu"
                aria-expanded={menuOpen}
                aria-controls="demo-menu"
                aria-label={`Menu, current screen: ${nav.find(item => item.id === view)?.label}`}
                onClick={() => setMenuOpen(true)}
              >
                Menu
              </DemoButton>
            </div>
            <div className={styles.view} key={view} data-view={view}>
              {children(view)}
            </div>
          </div>
        </div>

        <div role="status" className={styles.toast} data-visible={!!message}>
          {message}
        </div>

        <dialog
          ref={welcomeRef}
          className={styles.welcome}
          aria-labelledby="demo-welcome-title"
          onClose={rememberWelcome}
        >
          <span className={styles.logo}>
            <DemoIcon name={logo} />
          </span>
          <h2 id="demo-welcome-title">Welcome to the {product} demo</h2>
          <p>{welcome}</p>
          <div className={styles.welcomeActions}>
            <DemoButton variant="primary" onClick={startTour}>
              Take the tour
            </DemoButton>
            <DemoButton onClick={() => welcomeRef.current?.close()}>Explore on my own</DemoButton>
          </div>
        </dialog>

        {step !== undefined && (
          <DemoTour
            steps={tour}
            index={step}
            view={view}
            onGo={go}
            onStep={setStep}
            onEnd={() => setStep(undefined)}
          />
        )}
      </div>
    </DemoContext.Provider>
  );
};
