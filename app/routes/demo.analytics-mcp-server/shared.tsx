import { Badge, DemoIcon } from '~/components/demo';
import type { Tone } from '~/components/demo';
import { megabytes } from './engine';
import type { CallResult, Fetched, Outcome, World } from './engine';
import type { AppName } from './data';
import styles from './analytics.module.css';

export interface Store {
  world: World;
  /** Applies a pure change to the shared world and returns what it produced. */
  apply: <T extends { world: World }>(change: (world: World, now: number) => T) => T;
}

export const outcomeTone: Record<Outcome, Tone> = {
  ok: 'good',
  'dry run': 'warn',
  written: 'accent',
  partial: 'warn',
  refused: 'bad',
};

export const timeOfDay = (at: number) => {
  const date = new Date(at);

  return [date.getHours(), date.getMinutes(), date.getSeconds()]
    .map(part => String(part).padStart(2, '0'))
    .join(':');
};

export const Json = ({ value, label }: { value: unknown; label: string }) => (
  // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- scrollable region
  <pre className={styles.json} role="region" aria-label={label} tabIndex={0}>
    {JSON.stringify(value, null, 2)}
  </pre>
);

export const ToolStep = ({ call, open }: { call: CallResult; open?: boolean }) => (
  <details className={styles.step} open={open}>
    <summary>
      <DemoIcon name="terminal" size={15} />
      <code>{call.tool}</code>
      <Badge tone={outcomeTone[call.outcome]}>{call.outcome}</Badge>
      {!!call.cache && <Badge>member list: cache {call.cache}</Badge>}
      <span className={styles.ms}>{call.durationMs} ms</span>
    </summary>
    <div className={styles.stepBody}>
      <p className={styles.label}>Arguments</p>
      <Json value={call.args} label={`${call.tool} arguments`} />
      <p className={styles.label}>Result</p>
      <Json value={call.data} label={`${call.tool} result`} />
    </div>
  </details>
);

const drawings: Record<AppName, string> = {
  'Code editor': 'M10 20h30M18 28h56M18 36h38M26 44h60M26 52h24M18 60h46M10 68h20',
  'Design tool': 'M12 18h22v54H12zM46 24h52v36H46zM108 18h40v10h-40zM108 36h40v10h-40z',
  Browser: 'M10 18h140M16 30h80v22H16zM16 60h128M16 68h96M108 30h36v22h-36z',
  'Team chat': 'M12 18h30v56H12zM52 24h60v12H52zM78 44h70v12H78zM52 62h48v10H52z',
  Spreadsheet: 'M10 22h140M10 34h140M10 46h140M10 58h140M10 70h140M46 22v48M86 22v48M122 22v48',
};

/** Drawn placeholders: the demo never holds a picture of anything or anyone. */
export const Thumbnails = ({ images }: { images: readonly Fetched[] }) => (
  <ul className={styles.thumbs}>
    {images.map(image => (
      <li key={image.path}>
        <svg viewBox="0 0 160 90" role="img" aria-label={`${image.app} placeholder at ${image.time}`}>
          <rect width="160" height="90" className={styles.thumbBg} />
          <rect width="160" height="9" className={styles.thumbBar} />
          <path d={drawings[image.app]} className={styles.thumbLine} />
        </svg>
        <span>
          {image.time}, {image.app}
        </span>
        <span className={styles.small}>{megabytes(image.bytes)}</span>
      </li>
    ))}
  </ul>
);
