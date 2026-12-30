import { createContext, useContext, useEffect, useId, useRef } from 'react';
import type { ButtonHTMLAttributes, HTMLAttributes, ReactElement, ReactNode } from 'react';
import { cloneElement } from 'react';
import { classes } from '~/utils/style';
import { DemoIcon } from './demo-icon';
import type { DemoIconName } from './demo-icon';
import styles from './demo-kit.module.css';

export type Tone = 'neutral' | 'accent' | 'good' | 'warn' | 'bad';

/** Page title row. Every view starts with one; it renders the only h1. */
export const PageHeader = ({
  title,
  description,
  actions,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}) => (
  <header className={styles.pageHeader}>
    <div>
      <h1 className={styles.pageTitle}>{title}</h1>
      {!!description && <p className={styles.muted}>{description}</p>}
    </div>
    {!!actions && <div className={styles.row}>{actions}</div>}
  </header>
);

export interface CardProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  title?: string;
  description?: ReactNode;
  icon?: DemoIconName;
  actions?: ReactNode;
}

export const Card = ({
  title,
  description,
  icon,
  actions,
  children,
  className,
  ...rest
}: CardProps) => (
  <section className={classes(styles.card, className)} {...rest}>
    {!!title && (
      <div className={styles.cardHead}>
        {!!icon && (
          <span className={styles.iconTile}>
            <DemoIcon name={icon} />
          </span>
        )}
        <div className={styles.grow}>
          <h2 className={styles.cardTitle}>{title}</h2>
          {!!description && <p className={styles.muted}>{description}</p>}
        </div>
        {actions}
      </div>
    )}
    {children}
  </section>
);

/** Responsive grid: columns are never narrower than `min` px. */
export const Grid = ({
  min = 240,
  children,
  className,
  ...rest
}: HTMLAttributes<HTMLDivElement> & { min?: number }) => (
  <div
    className={classes(styles.grid, className)}
    style={{ gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, ${min}px), 1fr))` }}
    {...rest}
  >
    {children}
  </div>
);

export const Stack = ({ className, ...rest }: HTMLAttributes<HTMLDivElement>) => (
  <div className={classes(styles.stack, className)} {...rest} />
);

export const Row = ({ className, ...rest }: HTMLAttributes<HTMLDivElement>) => (
  <div className={classes(styles.row, className)} {...rest} />
);

export const Stat = ({
  label,
  value,
  hint,
  icon,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: DemoIconName;
}) => (
  <div className={styles.stat}>
    {!!icon && (
      <span className={styles.iconTile}>
        <DemoIcon name={icon} />
      </span>
    )}
    <div>
      <p className={styles.statValue}>{value}</p>
      <p className={styles.muted}>{label}</p>
      {!!hint && <p className={styles.hint}>{hint}</p>}
    </div>
  </div>
);

export const Badge = ({
  tone = 'neutral',
  icon,
  children,
}: {
  tone?: Tone;
  icon?: DemoIconName;
  children: ReactNode;
}) => (
  <span className={styles.badge} data-tone={tone}>
    {!!icon && <DemoIcon name={icon} size={13} />}
    {children}
  </span>
);

export interface DemoButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  icon?: DemoIconName;
  busy?: boolean;
}

/** Icon-only buttons must pass `aria-label`. */
export const DemoButton = ({
  variant = 'secondary',
  icon,
  busy,
  children,
  className,
  disabled,
  ...rest
}: DemoButtonProps) => (
  <button
    type="button"
    className={classes(styles.button, className)}
    data-variant={variant}
    data-icon-only={!children || undefined}
    disabled={disabled || busy}
    aria-busy={busy || undefined}
    {...rest}
  >
    {busy ? <span className={styles.spinner} /> : !!icon && <DemoIcon name={icon} size={16} />}
    {children}
  </button>
);

export interface TabItem<T extends string> {
  id: T;
  label: string;
  count?: number;
}

/** A row of toggle buttons that filters or switches what's below it. */
export function Segmented<T extends string>({
  label,
  items,
  value,
  onChange,
}: {
  label: string;
  items: readonly TabItem<T>[];
  value: T;
  onChange: (id: T) => void;
}) {
  return (
    <div className={styles.segmented} role="group" aria-label={label}>
      {items.map(item => (
        <button
          key={item.id}
          type="button"
          aria-pressed={item.id === value}
          className={styles.segment}
          onClick={() => onChange(item.id)}
        >
          {item.label}
          {item.count !== undefined && <span className={styles.count}>{item.count}</span>}
        </button>
      ))}
    </div>
  );
}

/** Label plus one input, select or textarea, wired together by id. */
export const Field = ({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactElement<{ id?: string; 'aria-describedby'?: string }>;
}) => {
  const id = useId();

  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      {cloneElement(children, { id, 'aria-describedby': hint ? `${id}-hint` : undefined })}
      {!!hint && (
        <p id={`${id}-hint`} className={styles.hint}>
          {hint}
        </p>
      )}
    </div>
  );
};

export const Meter = ({
  label,
  value,
  max = 100,
  text,
  tone = 'accent',
}: {
  label: string;
  value: number;
  max?: number;
  /** Visible value; defaults to a percentage. */
  text?: string;
  tone?: Tone;
}) => {
  const percent = Math.round(Math.min(1, value / max) * 100);

  return (
    <div className={styles.meter}>
      <div className={styles.meterHead}>
        <span>{label}</span>
        <span className={styles.meterValue}>{text ?? `${percent}%`}</span>
      </div>
      <div
        className={styles.meterTrack}
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={text}
        data-tone={tone}
      >
        <span style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
};

export interface Column<T> {
  id: string;
  header: string;
  cell: (row: T) => ReactNode;
  align?: 'end';
}

/** Scrolls sideways inside its own box on narrow screens. */
export function DataTable<T>({
  label,
  columns,
  rows,
  rowKey,
  empty = 'Nothing here yet.',
}: {
  label: string;
  columns: readonly Column<T>[];
  rows: readonly T[];
  rowKey: (row: T) => string;
  empty?: string;
}) {
  if (!rows.length) return <EmptyState title={empty} />;

  return (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- scrollable region
    <div className={styles.tableWrap} role="region" aria-label={label} tabIndex={0}>
      <table className={styles.table}>
        <thead>
          <tr>
            {columns.map(column => (
              <th key={column.id} scope="col" data-align={column.align}>
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(row => (
            <tr key={rowKey(row)}>
              {columns.map(column => (
                <td key={column.id} data-align={column.align}>
                  {column.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export const EmptyState = ({
  title,
  icon = 'inbox',
  children,
}: {
  title: string;
  icon?: DemoIconName;
  children?: ReactNode;
}) => (
  <div className={styles.empty}>
    <span className={styles.iconTile}>
      <DemoIcon name={icon} />
    </span>
    <p>{title}</p>
    {children}
  </div>
);

/** Native modal dialog: focus trap, Escape and inert background come free. */
export const Modal = ({
  open,
  title,
  onClose,
  children,
  footer,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) => {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;

    if (open && !dialog?.open) dialog?.showModal();
    if (!open && dialog?.open) dialog.close();
  }, [open]);

  return (
    <dialog ref={ref} className={styles.modal} aria-labelledby={titleId} onClose={onClose}>
      {open && (
        <>
          <div className={styles.modalHead}>
            <h2 id={titleId} className={styles.cardTitle}>
              {title}
            </h2>
            <DemoButton variant="ghost" icon="x" aria-label="Close" onClick={onClose} />
          </div>
          <div className={styles.stack}>{children}</div>
          {!!footer && <div className={styles.modalFoot}>{footer}</div>}
        </>
      )}
    </dialog>
  );
};

export interface DemoContextValue {
  /** Open another screen by its nav id. */
  go: (view: string) => void;
  /** Short confirmation at the bottom of the screen, read out politely. */
  toast: (message: string) => void;
}

export const DemoContext = createContext<DemoContextValue>({ go: () => {}, toast: () => {} });

export const useDemo = () => useContext(DemoContext);
