import { useState } from 'react';
import {
  Badge,
  Card,
  DataTable,
  DemoButton,
  EmptyState,
  Grid,
  PageHeader,
  Row,
  Segmented,
  Stack,
  Stat,
} from '~/components/demo';
import {
  degreeText,
  houseOfSign,
  lordOfHouse,
  planetOf,
  runningDashas,
  signOfHouse,
} from './astro';
import { NorthChart, SouthChart } from './charts';
import type { Selection } from './charts';
import { label, nakshatraName, planetName, signName } from './i18n';
import { DASHA_THEMES, HOUSE_DOMAINS } from './names';
import { birthText, ProfilePicker, SampleNotice, useKundli } from './shared';
import type { ChartPlanet, Dignity } from './types';
import styles from './kundli.module.css';

const dignityText: Record<Dignity, string> = {
  exalted: 'Exalted',
  moolatrikona: 'Moolatrikona',
  own: 'Own sign',
  friend: 'Friendly sign',
  neutral: 'Neutral sign',
  enemy: 'Unfriendly sign',
  debilitated: 'Debilitated',
};

const state = (planet: ChartPlanet) =>
  [planet.retrograde && 'retrograde', planet.combust && 'combust']
    .filter(Boolean)
    .join(', ') || 'direct';

type Varga = 'd1' | 'd9';
type Tab = 'planets' | 'houses' | 'yogas';

export const Kundli = () => {
  const { chart, profile, lang, today, dispatch, state: app } = useKundli();
  const [selection, setSelection] = useState<Selection>({ kind: 'house', house: 1 });
  const [varga, setVarga] = useState<Varga>('d1');
  const [tab, setTab] = useState<Tab>('planets');

  const lagnaSign = varga === 'd1' ? chart.lagna.sign : chart.navamsa.Lagna!;
  const placements = chart.planets.map(planet => ({
    id: planet.id,
    sign: varga === 'd1' ? planet.sign : chart.navamsa[planet.id]!,
  }));
  const Chart = app.chartStyle === 'north' ? NorthChart : SouthChart;
  const chartTitle = varga === 'd1' ? 'Lagna chart (D1)' : 'Navamsa (D9)';
  const moon = planetOf(chart, 'Moon');
  const running = runningDashas(chart, today)[0]!;

  const explain = () => {
    if (selection.kind === 'planet') {
      const planet = planetOf(chart, selection.id);
      const d9 = chart.navamsa[planet.id]!;

      return (
        <>
          <h3 className={styles.explainTitle}>
            {planetName(lang, planet.id)} in {signName(lang, planet.sign)},{' '}
            {label(lang, 'house').toLowerCase()} {planet.house}
          </h3>
          <Row>
            <Badge tone="accent">{degreeText(planet.degree)}</Badge>
            <Badge>
              {nakshatraName(lang, planet.nakshatra)}, pada {planet.pada}
            </Badge>
            <Badge
              tone={
                planet.dignity === 'debilitated' || planet.dignity === 'enemy'
                  ? 'warn'
                  : 'neutral'
              }
            >
              {dignityText[planet.dignity]}
            </Badge>
            {state(planet) !== 'direct' && <Badge tone="warn">{state(planet)}</Badge>}
          </Row>
          <p lang={lang}>{planet.reading[lang]}</p>
          <p className={styles.muted}>
            In the navamsa it sits in {signName(lang, d9)}, house{' '}
            {houseOfSign(chart.navamsa.Lagna!, d9)}.
            {varga === 'd9' && ' The reading above is for the birth chart.'}
          </p>
          {running.lord === planet.id && (
            <p className={styles.muted}>
              Its mahadasha is running now: {DASHA_THEMES[planet.id].en}.
            </p>
          )}
          <DemoButton
            className={styles.start}
            onClick={() => setSelection({ kind: 'house', house: planet.house })}
          >
            Explain house {planet.house}
          </DemoButton>
        </>
      );
    }

    const sign = signOfHouse(lagnaSign, selection.house);
    const lord = lordOfHouse(lagnaSign, selection.house);
    const lordSign = placements.find(item => item.id === lord)!.sign;
    const occupants = placements.filter(item => item.sign === sign);

    return (
      <>
        <h3 className={styles.explainTitle}>
          {label(lang, 'house')} {selection.house}: {signName(lang, sign)}
        </h3>
        <p>This house governs {HOUSE_DOMAINS[selection.house - 1]!.en}.</p>
        <p>
          Its lord is {planetName(lang, lord)}, placed in{' '}
          {signName(lang, lordSign)} in house {houseOfSign(lagnaSign, lordSign)}, so these
          matters are tied to {HOUSE_DOMAINS[houseOfSign(lagnaSign, lordSign) - 1]!.en}.
        </p>
        <Row>
          <span className={styles.muted}>
            {occupants.length ? 'Planets here:' : 'No planets sit in this house.'}
          </span>
          {occupants.map(item => (
            <DemoButton
              key={item.id}
              onClick={() => setSelection({ kind: 'planet', id: item.id })}
            >
              {planetName(lang, item.id)}
            </DemoButton>
          ))}
        </Row>
      </>
    );
  };

  return (
    <Stack>
      <PageHeader
        title={label(lang, 'kundli')}
        description={`${profile.name} · born ${birthText(profile.birth)} · ${profile.place}`}
        actions={<ProfilePicker />}
      />
      <SampleNotice />

      <Grid min={150}>
        <Stat
          label={label(lang, 'lagna')}
          value={signName(lang, chart.lagna.sign)}
          hint={degreeText(chart.lagna.degree)}
        />
        <Stat
          label={label(lang, 'moonSign')}
          value={signName(lang, moon.sign)}
          hint={degreeText(moon.degree)}
        />
        <Stat
          label={label(lang, 'sunSign')}
          value={signName(lang, planetOf(chart, 'Sun').sign)}
          hint="Sidereal, Lahiri"
        />
        <Stat
          label={label(lang, 'birthStar')}
          value={nakshatraName(lang, moon.nakshatra)}
          hint={`Pada ${moon.pada}`}
        />
      </Grid>

      <div className={styles.halves}>
        <Card
          title={label(lang, 'birthChart')}
          description="Select a house or a planet"
          data-tour="chart"
        >
          <Row className={styles.spread}>
            <Segmented
              label="Divisional chart"
              value={varga}
              onChange={setVarga}
              items={[
                { id: 'd1', label: 'D1' },
                { id: 'd9', label: 'D9' },
              ]}
            />
            <Segmented
              label="Chart style"
              value={app.chartStyle}
              onChange={style => dispatch({ type: 'chartStyle', style })}
              items={[
                { id: 'north', label: 'North Indian' },
                { id: 'south', label: 'South Indian' },
              ]}
            />
          </Row>
          <Chart
            lang={lang}
            lagnaSign={lagnaSign}
            placements={placements}
            selection={selection}
            onSelect={setSelection}
            title={chartTitle}
          />
          <p className={styles.muted}>
            {app.chartStyle === 'north'
              ? 'Numbers are signs, from 1 for Aries. The top diamond is house 1.'
              : 'Signs stay in fixed cells. Asc marks house 1.'}
          </p>
        </Card>

        <Card title={label(lang, 'explanation')} icon="info" data-tour="explain">
          <div className={styles.explain} aria-live="polite">
            {explain()}
          </div>
        </Card>
      </div>

      <Card title={label(lang, 'details')}>
        <Segmented
          label="Chart details"
          value={tab}
          onChange={setTab}
          items={[
            { id: 'planets', label: label(lang, 'planets') },
            { id: 'houses', label: label(lang, 'houses') },
            { id: 'yogas', label: label(lang, 'yogas'), count: chart.yogas.length },
          ]}
        />

        {tab === 'planets' && (
          <DataTable
            label="Planet positions"
            rows={chart.planets}
            rowKey={planet => planet.id}
            columns={[
              {
                id: 'planet',
                header: label(lang, 'planet'),
                cell: planet => (
                  <button
                    type="button"
                    className={styles.link}
                    aria-label={`Explain ${planetName(lang, planet.id)}`}
                    onClick={() => setSelection({ kind: 'planet', id: planet.id })}
                  >
                    {planetName(lang, planet.id)}
                  </button>
                ),
              },
              {
                id: 'sign',
                header: label(lang, 'sign'),
                cell: planet => signName(lang, planet.sign),
              },
              { id: 'degree', header: 'Degree', cell: p => degreeText(p.degree) },
              {
                id: 'star',
                header: 'Nakshatra',
                cell: p => `${nakshatraName(lang, p.nakshatra)} ${p.pada}`,
              },
              { id: 'house', header: label(lang, 'house'), cell: p => p.house },
              { id: 'dignity', header: 'Dignity', cell: p => dignityText[p.dignity] },
              { id: 'motion', header: 'State', cell: state },
            ]}
          />
        )}

        {tab === 'houses' && (
          <ol className={styles.houseList}>
            {HOUSE_DOMAINS.map((domain, index) => {
              const house = index + 1;
              const sign = signOfHouse(chart.lagna.sign, house);
              const occupants = chart.planets.filter(planet => planet.house === house);

              return (
                <li key={house}>
                  <button
                    type="button"
                    className={styles.link}
                    onClick={() => {
                      setVarga('d1');
                      setSelection({ kind: 'house', house });
                    }}
                  >
                    {label(lang, 'house')} {house}: {signName(lang, sign)}
                  </button>
                  <p className={styles.muted}>{domain.en}</p>
                  <p className={styles.muted}>
                    Lord {planetName(lang, lordOfHouse(chart.lagna.sign, house))}
                    {occupants.length > 0 &&
                      ` · holds ${occupants.map(p => planetName(lang, p.id)).join(', ')}`}
                  </p>
                </li>
              );
            })}
          </ol>
        )}

        {tab === 'yogas' &&
          (chart.yogas.length ? (
            <Grid min={260}>
              {chart.yogas.map((yoga, index) => {
                const cancelled = yoga.cancelledBy.length > 0;

                return (
                  <article key={`${yoga.key}-${index}`} className={styles.yoga}>
                    <h3>{yoga.name[lang]}</h3>
                    <Row>
                      <Badge
                        tone={cancelled ? 'neutral' : yoga.kind === 'yoga' ? 'good' : 'warn'}
                      >
                        {cancelled
                          ? 'Cancelled dosha'
                          : yoga.kind === 'yoga'
                            ? 'Yoga'
                            : 'Dosha'}
                      </Badge>
                      <Badge>Strength {yoga.strength} of 3</Badge>
                    </Row>
                    <p>{yoga.meaning[lang]}</p>
                    <p className={styles.muted}>Formed by: {yoga.detail}</p>
                    {cancelled && (
                      <p className={styles.muted}>
                        Cancelled because: {yoga.cancelledBy.join('; ')}
                      </p>
                    )}
                  </article>
                );
              })}
            </Grid>
          ) : (
            <EmptyState title="No classical yogas or doshas found in this chart." />
          ))}
      </Card>
    </Stack>
  );
};
