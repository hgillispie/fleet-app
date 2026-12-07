/**
 * Ground portal component library.
 * Stand-in for the ground-portal design system package (@panasonic/ground-ui in a real setup).
 * Every screen is built from these components; style only with tokens.css variables.
 */
import { useId, type ButtonHTMLAttributes, type ReactNode } from 'react';

const cx = (...parts: Array<string | false | null | undefined>) => parts.filter(Boolean).join(' ');

/* ---------- Layout ---------- */

export function Page({ children }: { children: ReactNode }) {
  return <div className="gp-page">{children}</div>;
}

export function PageHeader({ title, description, breadcrumb, actions }: {
  title: ReactNode;
  description?: ReactNode;
  breadcrumb?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="gp-page-header">
      <div className="gp-page-header__text">
        {breadcrumb && <p className="gp-breadcrumb">{breadcrumb}</p>}
        <h1 className="gp-page-title">{title}</h1>
        {description && <p className="gp-page-description">{description}</p>}
      </div>
      {actions && <div className="gp-page-header__actions">{actions}</div>}
    </header>
  );
}

export function Panel({ title, subtitle, actions, flush, children }: {
  title?: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  /** Remove body padding, for tables and lists that run edge to edge. */
  flush?: boolean;
  children: ReactNode;
}) {
  return (
    <section className="gp-panel">
      {(title || actions) && (
        <header className="gp-panel__header">
          <div>
            {title && <h2 className="gp-panel__title">{title}</h2>}
            {subtitle && <p className="gp-panel__subtitle">{subtitle}</p>}
          </div>
          {actions && <div className="gp-panel__actions">{actions}</div>}
        </header>
      )}
      <div className={cx('gp-panel__body', flush && 'gp-panel__body--flush')}>{children}</div>
    </section>
  );
}

/* ---------- Summary ---------- */

export interface SummaryItem {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
}

export function SummaryStrip({ items }: { items: SummaryItem[] }) {
  return (
    <dl className="gp-summary" style={{ margin: 0 }}>
      {items.map((i) => (
        <div className="gp-summary__item" key={i.label}>
          <dt className="gp-summary__label">{i.label}</dt>
          <dd className="gp-summary__value" style={{ marginInlineStart: 0 }}>{i.value}</dd>
          {i.hint && <dd className="gp-summary__hint" style={{ marginInlineStart: 0 }}>{i.hint}</dd>}
        </div>
      ))}
    </dl>
  );
}

/* ---------- Status ---------- */

export type Tone = 'ok' | 'warn' | 'critical' | 'info' | 'neutral';

export function StatusTag({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={cx('gp-status', `gp-status--${tone}`)}>
      <span className="gp-status__dot" aria-hidden />
      {children}
    </span>
  );
}

/* ---------- Actions ---------- */

export function Button({ variant = 'secondary', size, className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm';
}) {
  return <button type="button" className={cx('gp-btn', `gp-btn--${variant}`, size === 'sm' && 'gp-btn--sm', className)} {...rest} />;
}

/* ---------- Filters ---------- */

export function Toolbar({ children, count }: { children: ReactNode; count?: ReactNode }) {
  return (
    <div className="gp-toolbar">
      {children}
      {count !== undefined && <span className="gp-toolbar__count">{count}</span>}
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder, label }: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  label: string;
}) {
  return (
    <input
      className="gp-input"
      type="search"
      aria-label={label}
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

export function Select<T extends string>({ value, onChange, options, label }: {
  value: T;
  onChange: (v: T) => void;
  options: Array<{ value: T; label: string }>;
  label: string;
}) {
  return (
    <select className="gp-select" aria-label={label} value={value} onChange={(e) => onChange(e.target.value as T)}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange, label }: {
  tabs: Array<{ value: T; label: string; count?: number }>;
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div className="gp-tabs" role="tablist" aria-label={label}>
      {tabs.map((t) => (
        <button key={t.value} role="tab" aria-selected={t.value === value} onClick={() => onChange(t.value)}>
          {t.label}
          {t.count !== undefined && <span className="gp-tabs__count">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

/* ---------- Data table ---------- */

export interface Column<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  align?: 'left' | 'right';
  width?: number | string;
}

export function DataTable<T>({ columns, rows, rowKey, onRowClick, selectedKey, empty }: {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  selectedKey?: string;
  empty?: ReactNode;
}) {
  if (rows.length === 0) {
    return <div className="gp-empty">{empty ?? <p className="gp-empty__title">Nothing to show</p>}</div>;
  }
  return (
    <div className="gp-table-wrap">
      <table className="gp-table">
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key} className={c.align === 'right' ? 'gp-align-right' : undefined} style={{ width: c.width }}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const k = rowKey(r);
            return (
              <tr
                key={k}
                data-clickable={onRowClick ? 'true' : undefined}
                aria-selected={selectedKey === k || undefined}
                onClick={onRowClick ? () => onRowClick(r) : undefined}
              >
                {columns.map((c) => (
                  <td key={c.key} className={c.align === 'right' ? 'gp-align-right' : undefined}>
                    {c.render(r)}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** Two-line table cell: a primary value with a muted line under it. */
export function CellStack({ primary, secondary }: { primary: ReactNode; secondary?: ReactNode }) {
  return (
    <>
      <span className="gp-cell-primary">{primary}</span>
      {secondary && <span className="gp-cell-secondary">{secondary}</span>}
    </>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="gp-empty">
      <p className="gp-empty__title">{title}</p>
      {children}
    </div>
  );
}

/* ---------- Progress ---------- */

export function Progress({ value, max, label }: { value: number; max: number; label?: ReactNode }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div className="gp-progress">
      <div className="gp-progress__track" role="progressbar" aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}>
        <div className="gp-progress__fill" style={{ width: `${pct}%` }} />
      </div>
      <span className="gp-progress__label">{label ?? `${value} of ${max}`}</span>
    </div>
  );
}

/* ---------- Fleet strip ---------- */

export type FleetCellState = 'ok' | 'progress' | 'pending' | 'warn' | 'critical';

export interface FleetCell {
  id: string;
  label: string;
  state: FleetCellState;
}

const DEFAULT_LABELS: Record<FleetCellState, string> = {
  ok: 'Complete',
  progress: 'In progress',
  pending: 'Not started',
  warn: 'Behind',
  critical: 'Failed',
};

const STATE_ORDER: FleetCellState[] = ['ok', 'progress', 'pending', 'warn', 'critical'];

/**
 * One cell per aircraft, colored by state: the ground portal's signature view of a fleet.
 * Pass `groups` to show one row per aircraft type, and `labels` to word the states for the context.
 */
export function FleetStrip({ cells, groups, labels }: {
  cells?: FleetCell[];
  groups?: Array<{ label: string; cells: FleetCell[] }>;
  labels?: Partial<Record<FleetCellState, string>>;
}) {
  const id = useId();
  const words = { ...DEFAULT_LABELS, ...labels };
  const rows = groups ?? [{ label: '', cells: cells ?? [] }];
  const all = rows.flatMap((r) => r.cells);
  const counts = all.reduce<Record<string, number>>((acc, c) => ({ ...acc, [c.state]: (acc[c.state] ?? 0) + 1 }), {});
  return (
    <div className="gp-fleet-strip">
      <div role="img" aria-labelledby={id} className="gp-fleet-strip__rows">
        {rows.map((r) => (
          <div key={r.label || 'all'} className={r.label ? 'gp-fleet-strip__row' : undefined}>
            {r.label && (
              <span className="gp-fleet-strip__row-label">
                {r.label} <span className="gp-num">{r.cells.length}</span>
              </span>
            )}
            <div className="gp-fleet-strip__cells">
              {r.cells.map((c) => (
                <span key={c.id} className="gp-fleet-strip__cell" data-state={c.state} title={`${c.label}: ${words[c.state]}`} />
              ))}
            </div>
          </div>
        ))}
      </div>
      <ul className="gp-fleet-strip__legend" id={id}>
        {STATE_ORDER.filter((s) => counts[s]).map((s) => (
          <li key={s}>
            <span className="gp-fleet-strip__swatch gp-fleet-strip__cell" data-state={s} />
            {words[s]} <span className="gp-num">{counts[s]}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Groups fleet cells into one row per aircraft type, in the order types first appear. */
export function groupCellsBy<T>(items: T[], groupOf: (item: T) => string, toCell: (item: T) => FleetCell) {
  const map = new Map<string, FleetCell[]>();
  for (const i of items) map.set(groupOf(i), [...(map.get(groupOf(i)) ?? []), toCell(i)]);
  return [...map.entries()].map(([label, cells]) => ({ label, cells }));
}

/* ---------- Details ---------- */

export function DescriptionList({ items }: { items: Array<{ term: string; value: ReactNode }> }) {
  return (
    <dl className="gp-dl">
      {items.map((i) => (
        <div key={i.term} style={{ display: 'contents' }}>
          <dt>{i.term}</dt>
          <dd>{i.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** A list of items that need someone's attention, each with an optional action. */
export function AttentionList({ items }: {
  items: Array<{ id: string; tone: Tone; title: ReactNode; meta?: ReactNode; action?: ReactNode }>;
}) {
  if (items.length === 0) return <EmptyState title="Nothing needs attention" />;
  return (
    <ul className="gp-list">
      {items.map((i) => (
        <li key={i.id} className="gp-list__item">
          <StatusTag tone={i.tone}>{toneLabel[i.tone]}</StatusTag>
          <div className="gp-list__text">
            <p className="gp-list__title">{i.title}</p>
            {i.meta && <p className="gp-list__meta">{i.meta}</p>}
          </div>
          {i.action}
        </li>
      ))}
    </ul>
  );
}

const toneLabel: Record<Tone, string> = {
  ok: 'Done',
  warn: 'Review',
  critical: 'Action',
  info: 'Info',
  neutral: 'Note',
};

/* ---------- Select list ---------- */

export interface SelectListItem {
  id: string;
  label: ReactNode;
  meta?: ReactNode;
  trailing?: ReactNode;
}

/** A grouped, single-select list for picking one record (an aircraft, a plan) to show beside it. */
export function SelectList({ groups, selectedId, onSelect, label }: {
  groups: Array<{ label: string; items: SelectListItem[] }>;
  selectedId?: string;
  onSelect: (id: string) => void;
  label: string;
}) {
  return (
    <div className="gp-select-list" role="listbox" aria-label={label}>
      {groups.map((g) => (
        <div key={g.label} role="group" aria-label={g.label}>
          <p className="gp-select-list__group">
            {g.label} <span className="gp-num">{g.items.length}</span>
          </p>
          {g.items.map((i) => (
            <button
              key={i.id}
              type="button"
              role="option"
              aria-selected={i.id === selectedId}
              className="gp-select-list__item"
              onClick={() => onSelect(i.id)}
            >
              <span className="gp-select-list__text">
                <span className="gp-select-list__label">{i.label}</span>
                {i.meta && <span className="gp-select-list__meta">{i.meta}</span>}
              </span>
              {i.trailing}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}
