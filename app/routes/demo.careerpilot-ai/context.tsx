import { createContext, useContext } from 'react';
import { Badge, DemoIcon } from '~/components/demo';
import type { Action, State } from './logic';
import styles from './careerpilot.module.css';

export interface AppContextValue {
  state: State;
  dispatch: (action: Action) => void;
  /** Keys of simulated AI calls still running. */
  busy: ReadonlySet<string>;
  /**
   * Runs `done` after a short pause, counting one call against the free tier.
   * Kept above the screens so the result still arrives if the visitor moves on.
   */
  runAi: (key: string, done: () => void, counted?: boolean) => void;
}

export const AppContext = createContext<AppContextValue | null>(null);

export const useApp = () => useContext(AppContext)!;

export const SimulatedNote = () => (
  <p className={styles.note}>
    <DemoIcon name="sparkles" size={14} />
    Simulated AI reply: prewritten or built in your browser, not from a model.
  </p>
);

export const ScoreBadge = ({ score, rough }: { score: number; rough?: boolean }) => (
  <Badge tone={rough ? 'neutral' : score >= 80 ? 'good' : score >= 65 ? 'warn' : 'bad'}>
    {rough ? 'Quick score' : 'Match'} {score}
  </Badge>
);
