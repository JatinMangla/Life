import { useState } from 'react';
import type { PointerEvent } from 'react';
import styles from './demo-charts.module.css';

export interface ChartSeries {
  name: string;
  values: readonly number[];
}

interface ChartProps {
  /** Says what the chart shows; also captions the screen-reader table. */
  label: string;
  /** One per value. */
  labels: readonly string[];
  /** Three at most: beyond that the colours stop being safely distinguishable. */
  series: readonly ChartSeries[];
  format?: (value: number) => string;
}

const WIDTH = 640;
const HEIGHT = 220;
const PAD = { top: 12, right: 12, bottom: 28 };

function niceMax(value: number): number {
  const power = 10 ** Math.floor(Math.log10(value || 1));
  const step = [1, 2, 4, 5, 8, 10].find(entry => entry * power >= value) ?? 10;

  return step * power;
}

function Chart({
  kind,
  label,
  labels,
  series,
  format = String,
}: ChartProps & { kind: 'line' | 'bar' }) {
  const [active, setActive] = useState<number>();
  const max = niceMax(Math.max(...series.flatMap(entry => entry.values)));
  // Room for the longest axis label at the larger phone text size.
  const left = Math.max(44, 12 + 10 * Math.max(...[0, 0.5, 1].map(s => format(max * s).length)));
  const plotWidth = WIDTH - left - PAD.right;
  const plotHeight = HEIGHT - PAD.top - PAD.bottom;
  const band = plotWidth / labels.length;
  const x = (index: number) => left + band * (index + 0.5);
  const y = (value: number) => PAD.top + plotHeight * (1 - value / max);
  const labelEvery = Math.ceil(labels.length / 8);
  const barWidth = Math.min(24, (band * 0.7) / series.length - 2);

  const handleMove = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const position = ((event.clientX - box.left) / box.width) * WIDTH - left;

    setActive(Math.max(0, Math.min(labels.length - 1, Math.floor(position / band))));
  };

  return (
    <figure className={styles.chart}>
      {series.length > 1 && (
        <ul className={styles.legend} aria-hidden="true">
          {series.map((entry, index) => (
            <li key={entry.name}>
              <span className={styles.swatch} data-series={index + 1} />
              {entry.name}
            </li>
          ))}
        </ul>
      )}
      <div className={styles.plot}>
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          aria-hidden="true"
          onPointerMove={handleMove}
          onPointerLeave={() => setActive(undefined)}
        >
          {[0, 0.5, 1].map(step => (
            <g key={step}>
              <line
                className={styles.grid}
                x1={left}
                x2={WIDTH - PAD.right}
                y1={y(max * step)}
                y2={y(max * step)}
              />
              <text className={styles.tick} x={left - 8} y={y(max * step) + 4} textAnchor="end">
                {format(max * step)}
              </text>
            </g>
          ))}
          {labels.map(
            (entry, index) =>
              index % labelEvery === 0 && (
                <text
                  key={`${entry}-${index}`}
                  className={styles.tick}
                  x={x(index)}
                  y={HEIGHT - 8}
                  textAnchor="middle"
                >
                  {entry}
                </text>
              )
          )}
          {active !== undefined && kind === 'line' && (
            <line
              className={styles.cursor}
              x1={x(active)}
              x2={x(active)}
              y1={PAD.top}
              y2={PAD.top + plotHeight}
            />
          )}
          {series.map((entry, seriesIndex) =>
            kind === 'line' ? (
              <g key={entry.name} data-series={seriesIndex + 1}>
                <polyline
                  className={styles.line}
                  points={entry.values.map((value, index) => `${x(index)},${y(value)}`).join(' ')}
                />
                {active !== undefined && (
                  <circle
                    className={styles.dot}
                    cx={x(active)}
                    cy={y(entry.values[active] ?? 0)}
                    r="5"
                  />
                )}
              </g>
            ) : (
              <g key={entry.name} data-series={seriesIndex + 1}>
                {entry.values.map((value, index) => {
                  const start =
                    x(index) - ((barWidth + 2) * series.length) / 2 + seriesIndex * (barWidth + 2);
                  const height = plotHeight * (value / max);
                  const radius = Math.min(4, height, barWidth / 2);

                  // Rounded at the value end only, square on the baseline.
                  return (
                    <path
                      key={index}
                      className={styles.bar}
                      data-dim={active !== undefined && active !== index}
                      d={`M${start},${y(0)}v${-(height - radius)}q0,${-radius} ${radius},${-radius}h${
                        barWidth - radius * 2
                      }q${radius},0 ${radius},${radius}v${height - radius}z`}
                    />
                  );
                })}
              </g>
            )
          )}
        </svg>
        {active !== undefined && (
          <div
            className={styles.tooltip}
            data-flip={active > labels.length / 2}
            style={{ left: `${(x(active) / WIDTH) * 100}%` }}
          >
            <strong>{labels[active]}</strong>
            {series.map((entry, index) => (
              <span key={entry.name}>
                <span className={styles.swatch} data-series={index + 1} />
                {entry.name}: {format(entry.values[active] ?? 0)}
              </span>
            ))}
          </div>
        )}
      </div>
      {/* Hidden on a wrapper: a table ignores the 1px width and grew past phones. */}
      <div className={styles.srOnly}>
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">Period</th>
              {series.map(entry => (
                <th key={entry.name} scope="col">
                  {entry.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {labels.map((entry, index) => (
              <tr key={`${entry}-${index}`}>
                <th scope="row">{entry}</th>
                {series.map(item => (
                  <td key={item.name}>{format(item.values[index] ?? 0)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}

export const LineChart = (props: ChartProps) => <Chart kind="line" {...props} />;
export const BarChart = (props: ChartProps) => <Chart kind="bar" {...props} />;
