import type { KeyboardEvent, ReactNode } from 'react';
import { houseOfSign, signOfHouse } from './astro';
import { planetName, signName } from './i18n';
import { PLANET_ABBR } from './names';
import type { Lang, PlanetId } from './types';
import styles from './kundli.module.css';

export type Selection = { kind: 'house'; house: number } | { kind: 'planet'; id: PlanetId };

export interface ChartProps {
  lang: Lang;
  lagnaSign: number;
  placements: readonly { id: PlanetId; sign: number }[];
  selection: Selection;
  onSelect: (selection: Selection) => void;
  title: string;
}

/** North Indian houses are fixed; the sign numbers rotate with the lagna. */
const NORTH = [
  { points: '200,0 300,100 200,200 100,100', at: [200, 92], sign: [200, 174], per: 3 },
  { points: '0,0 200,0 100,100', at: [100, 34], sign: [100, 82], per: 3 },
  { points: '0,0 100,100 0,200', at: [36, 100], sign: [80, 105], per: 2 },
  { points: '0,200 100,100 200,200 100,300', at: [92, 200], sign: [172, 205], per: 3 },
  { points: '0,200 100,300 0,400', at: [36, 300], sign: [80, 305], per: 2 },
  { points: '0,400 100,300 200,400', at: [100, 366], sign: [100, 328], per: 3 },
  { points: '200,400 100,300 200,200 300,300', at: [200, 308], sign: [200, 236], per: 3 },
  { points: '200,400 300,300 400,400', at: [300, 366], sign: [300, 328], per: 3 },
  { points: '400,400 300,300 400,200', at: [364, 300], sign: [320, 305], per: 2 },
  { points: '400,200 300,300 200,200 300,100', at: [308, 200], sign: [228, 205], per: 3 },
  { points: '400,200 300,100 400,0', at: [364, 100], sign: [320, 105], per: 2 },
  { points: '400,0 300,100 200,0', at: [300, 34], sign: [300, 82], per: 3 },
] as const;

/** South Indian signs are fixed cells, Aries second from the top left. */
const SOUTH: readonly (readonly [number, number])[] = [
  [1, 0],
  [2, 0],
  [3, 0],
  [3, 1],
  [3, 2],
  [3, 3],
  [2, 3],
  [1, 3],
  [0, 3],
  [0, 2],
  [0, 1],
  [0, 0],
];

const press = (action: () => void) => ({
  role: 'button',
  tabIndex: 0,
  onClick: action,
  onKeyDown: (event: KeyboardEvent) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    action();
  },
});

// The name starts with the text drawn in the cell, so voice control can use it.
const houseName = (
  lang: Lang,
  visible: string,
  house: number,
  planets: readonly { id: PlanetId }[]
) =>
  `${visible}, house ${house}: ${
    planets.length
      ? planets.map(planet => planetName(lang, planet.id)).join(', ')
      : 'no planets'
  }`;

const Planet = ({
  x,
  y,
  id,
  lang,
  selection,
  onSelect,
}: {
  x: number;
  y: number;
  id: PlanetId;
  lang: Lang;
  selection: Selection;
  onSelect: ChartProps['onSelect'];
}) => {
  const selected = selection.kind === 'planet' && selection.id === id;

  return (
    <g
      className={styles.planet}
      aria-pressed={selected}
      aria-label={`${PLANET_ABBR[id][lang]} ${planetName(lang, id)}`}
      {...press(() => onSelect({ kind: 'planet', id }))}
    >
      <rect x={x - 15} y={y - 13} width="30" height="24" rx="6" />
      <text x={x} y={y + 4} textAnchor="middle">
        {PLANET_ABBR[id][lang]}
      </text>
    </g>
  );
};

const Frame = ({ title, children }: { title: string; children: ReactNode }) => (
  <svg viewBox="-2 -2 404 404" className={styles.chart} role="group" aria-label={title}>
    {children}
  </svg>
);

export const NorthChart = (props: ChartProps) => {
  const { lang, lagnaSign, placements, selection, onSelect, title } = props;
  const houses = NORTH.map((shape, index) => {
    const house = index + 1;
    const sign = signOfHouse(lagnaSign, house);

    return {
      ...shape,
      signAt: shape.sign,
      house,
      sign,
      planets: placements.filter(p => houseOfSign(lagnaSign, p.sign) === house),
    };
  });

  return (
    <Frame title={title}>
      {houses.map(item => (
        <g
          key={item.house}
          className={styles.house}
          aria-pressed={selection.kind === 'house' && selection.house === item.house}
          aria-label={houseName(
            lang,
            `${item.sign + 1} ${signName(lang, item.sign)}`,
            item.house,
            item.planets
          )}
          {...press(() => onSelect({ kind: 'house', house: item.house }))}
        >
          <polygon points={item.points} />
          <text
            x={item.signAt[0]}
            y={item.signAt[1]}
            textAnchor="middle"
            className={styles.signNumber}
          >
            {item.sign + 1}
          </text>
        </g>
      ))}
      {houses.map(item =>
        item.planets.map((planet, index) => {
          const perRow = item.per;
          const rows = Math.ceil(item.planets.length / perRow);
          const row = Math.floor(index / perRow);
          const inRow = Math.min(item.planets.length - row * perRow, perRow);

          return (
            <Planet
              key={planet.id}
              id={planet.id}
              x={item.at[0] + ((index % perRow) - (inRow - 1) / 2) * 31}
              y={item.at[1] + (row - (rows - 1) / 2) * 25}
              lang={lang}
              selection={selection}
              onSelect={onSelect}
            />
          );
        })
      )}
    </Frame>
  );
};

export const SouthChart = (props: ChartProps) => {
  const { lang, lagnaSign, placements, selection, onSelect, title } = props;
  const cells = SOUTH.map(([column, row], sign) => ({
    sign,
    x: column * 100,
    y: row * 100,
    house: houseOfSign(lagnaSign, sign),
    planets: placements.filter(p => p.sign === sign),
  }));

  return (
    <Frame title={title}>
      {cells.map(cell => (
        <g
          key={cell.sign}
          className={styles.house}
          aria-pressed={selection.kind === 'house' && selection.house === cell.house}
          aria-label={houseName(
            lang,
            `${signName(lang, cell.sign)}${cell.house === 1 ? (lang === 'hi' ? ' लग्न' : ' Asc') : ''}`,
            cell.house,
            cell.planets
          )}
          {...press(() => onSelect({ kind: 'house', house: cell.house }))}
        >
          <rect x={cell.x} y={cell.y} width="100" height="100" />
          {/* One text element, so the two words read as one label. */}
          <text x={cell.x + 8} y={cell.y + 18} className={styles.signNumber}>
            {signName(lang, cell.sign)}
            {cell.house === 1 && (
              <tspan x={cell.x + 8} y={cell.y + 92} className={styles.ascendant}>
                {lang === 'hi' ? ' लग्न' : ' Asc'}
              </tspan>
            )}
          </text>
        </g>
      ))}
      {cells.map(cell =>
        cell.planets.map((planet, index) => (
          <Planet
            key={planet.id}
            id={planet.id}
            x={cell.x + 19 + (index % 3) * 31}
            y={cell.y + 42 + Math.floor(index / 3) * 25}
            lang={lang}
            selection={selection}
            onSelect={onSelect}
          />
        ))
      )}
      <text x="200" y="206" textAnchor="middle" className={styles.centre}>
        {title}
      </text>
    </Frame>
  );
};

/** Drawn from the Sun–Moon elongation: waxing lights the right side. */
export const MoonPhase = ({ elongation }: { elongation: number }) => {
  const waxing = elongation <= 180;
  const phase = waxing ? elongation : 360 - elongation;
  const radius = 9;
  const curve = Math.abs(Math.cos((phase * Math.PI) / 180)) * radius;
  const outer = waxing ? 1 : 0;
  const inner = phase < 90 === waxing ? 0 : 1;

  return (
    <svg
      className={styles.moon}
      width="20"
      height="20"
      viewBox="-10 -10 20 20"
      aria-hidden="true"
    >
      <circle r={radius} fill="#232946" stroke="#59618f" strokeWidth="0.8" />
      {phase >= 1 && (
        <path
          d={`M 0 ${-radius} A ${radius} ${radius} 0 0 ${outer} 0 ${radius} A ${curve} ${radius} 0 0 ${inner} 0 ${-radius} Z`}
          fill="#f0d89a"
        />
      )}
    </svg>
  );
};
