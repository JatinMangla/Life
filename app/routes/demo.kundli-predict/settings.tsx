import { Card, PageHeader, Segmented, Stack, useDemo } from '~/components/demo';
import { label } from './i18n';
import { useKundli } from './shared';
import styles from './kundli.module.css';

export const Settings = () => {
  const { state, dispatch, lang } = useKundli();
  const { toast } = useDemo();

  return (
    <Stack>
      <PageHeader
        title={label(lang, 'settings')}
        description="Choices apply to every screen."
      />
      <Card
        title={label(lang, 'language')}
        description="Translates navigation, headings and the names of planets, signs, stars and tithis. Some explanations stay in English."
      >
        <Segmented
          label="Language"
          value={state.lang}
          onChange={next => {
            dispatch({ type: 'lang', lang: next });
            toast(next === 'hi' ? 'भाषा: हिन्दी' : 'Language set to English.');
          }}
          items={[
            { id: 'en', label: 'English' },
            { id: 'hi', label: 'हिन्दी' },
          ]}
        />
      </Card>
      <Card
        title={label(lang, 'chartStyle')}
        description="How the kundli is drawn."
      >
        <Segmented
          label="Chart style"
          value={state.chartStyle}
          onChange={style => {
            dispatch({ type: 'chartStyle', style });
            toast(`Charts now use the ${style} Indian style.`);
          }}
          items={[
            { id: 'north', label: 'North Indian' },
            { id: 'south', label: 'South Indian' },
          ]}
        />
      </Card>
      <Card title={label(lang, 'about')} icon="info">
        <ul className={styles.about}>
          <li>
            The three sample charts, their yogas and the daily panchang were calculated
            beforehand with the real app’s engine (Lahiri ayanamsa, whole-sign houses).
          </li>
          <li>Dasha dates and guna scores are calculated in your browser.</li>
          <li>
            Panchang and day timings are for New Delhi, from 2026 to 2030. In the real app
            you set where you are.
          </li>
          <li>
            Profiles you add show a marked sample chart, and readings are simulated from
            templates.
          </li>
        </ul>
      </Card>
    </Stack>
  );
};
