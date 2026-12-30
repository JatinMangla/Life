import { createContext, useContext } from 'react';
import type { Dispatch } from 'react';
import { Field } from '~/components/demo';
import { formatDate } from '~/utils/demo';
import { chartById } from './astro';
import { label } from './i18n';
import type { Action, State } from './state';
import styles from './kundli.module.css';

export interface KundliContextValue {
  state: State;
  dispatch: Dispatch<Action>;
  today: string;
}

export const KundliContext = createContext<KundliContextValue | null>(null);

export function useKundli() {
  const value = useContext(KundliContext)!;
  const profile =
    value.state.profiles.find(item => item.id === value.state.activeId) ??
    value.state.profiles[0]!;

  return { ...value, profile, chart: chartById(profile.chartId), lang: value.state.lang };
}

export const longDate = (date: string) =>
  formatDate(date, { day: 'numeric', month: 'short', year: 'numeric' });

export const birthText = (birth: string) =>
  `${longDate(birth.slice(0, 10))}, ${birth.slice(11, 16)}`;

export const ProfilePicker = () => {
  const { state, dispatch, lang } = useKundli();

  return (
    <div className={styles.picker}>
      <Field label={label(lang, 'profile')}>
        <select
          value={state.activeId}
          onChange={event => dispatch({ type: 'select', id: event.target.value })}
        >
          {state.profiles.map(profile => (
            <option key={profile.id} value={profile.id}>
              {profile.name}
              {profile.borrowed ? ' (sample chart)' : ''}
            </option>
          ))}
        </select>
      </Field>
    </div>
  );
};

/** Shown wherever a visitor's own profile is displaying someone else's chart. */
export const SampleNotice = () => {
  const { profile, chart } = useKundli();
  if (!profile.borrowed) return null;

  return (
    <p className={styles.notice} role="note">
      <strong>Sample chart.</strong> This demo does not compute new charts, so what you
      see for {profile.name} is the chart of the sample profile {chart.name}. It is not
      calculated from the birth details you entered.
    </p>
  );
};
