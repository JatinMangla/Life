import { createContext, useContext } from 'react';
import { Badge, DemoIcon } from '~/components/demo';
import type { Tone } from '~/components/demo';
import type { Action, Outcome, State, Trail } from './engine';
import type { Practice, PracticeAction } from './practice';
import styles from './voice.module.css';

export type UiLang = 'en' | 'hi';

export interface AppContextValue {
  state: State;
  dispatch: (action: Action) => void;
  /** A sentence being "thought about"; kept above the screens so it always lands. */
  thinking?: string;
  ask: (text: string, voice?: boolean) => void;
  uiLang: UiLang;
  setUiLang: (lang: UiLang) => void;
  readAloud: boolean;
  setReadAloud: (on: boolean) => void;
  practice: Practice | null;
  practise: (action: PracticeAction) => void;
  /** Which client the Clients screen shows. */
  openClientId: string;
  openClient: (id: string) => void;
}

export const AppContext = createContext<AppContextValue | null>(null);

export const useApp = () => useContext(AppContext)!;

export const outcomes: Record<Outcome, { label: string; tone: Tone }> = {
  done: { label: 'Done', tone: 'good' },
  waiting: { label: 'Waiting for your yes', tone: 'warn' },
  asked: { label: 'Asked for more', tone: 'accent' },
  refused: { label: 'Refused', tone: 'bad' },
};

export const OutcomeBadge = ({ outcome }: { outcome: Outcome }) => (
  <Badge tone={outcomes[outcome].tone}>{outcomes[outcome].label}</Badge>
);

export const CheckList = ({ trail }: { trail: Trail }) => (
  <dl className={styles.trailBody}>
    <dt>AI proposed</dt>
    <dd>{trail.proposed}</dd>
    <dt>Server checked</dt>
    <dd>
      <ul className={styles.checks}>
        {trail.checks.map(check => (
          <li key={check.label} data-ok={check.ok}>
            <DemoIcon name={check.ok ? 'check' : 'x'} size={14} />
            <span>
              <span className={styles.srOnly}>{check.ok ? 'Passed: ' : 'Not passed: '}</span>
              {check.label}
            </span>
          </li>
        ))}
      </ul>
    </dd>
  </dl>
);

export const SimulatedNote = ({ children }: { children: string }) => (
  <p className={styles.note}>
    <DemoIcon name="sparkles" size={14} />
    {children}
  </p>
);
