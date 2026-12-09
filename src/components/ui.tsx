import { useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { formatMoney, formatSigned } from '../domain/money';
import { formatMonth, shiftMonth } from '../domain/dates';

export function PageHeader({ title, back, action }: { title: string; back?: boolean; action?: ReactNode }) {
  const navigate = useNavigate();
  return (
    <header className="page-header">
      {back && (
        <button type="button" className="back" onClick={() => navigate(-1)} aria-label="Volver">
          ‹
        </button>
      )}
      <h1>{title}</h1>
      {action && <div className="page-header-action">{action}</div>}
    </header>
  );
}

type Tone = 'auto' | 'income' | 'expense' | 'plain';

/** An amount in euros. 'auto' colours by sign. */
export function Money({ cents, tone = 'plain', signed = false, className = '' }: { cents: number; tone?: Tone; signed?: boolean; className?: string }) {
  const resolved = tone === 'auto' ? (cents > 0 ? 'income' : cents < 0 ? 'expense' : 'plain') : tone;
  return <span className={`money tone-${resolved} ${className}`}>{signed ? formatSigned(cents) : formatMoney(cents)}</span>;
}

export function MonthSwitcher({ month, onChange }: { month: string; onChange: (m: string) => void }) {
  return (
    <div className="month-switcher">
      <button type="button" onClick={() => onChange(shiftMonth(month, -1))} aria-label="Mes anterior">‹</button>
      <span>{formatMonth(month)}</span>
      <button type="button" onClick={() => onChange(shiftMonth(month, 1))} aria-label="Mes siguiente">›</button>
    </div>
  );
}

export interface Choice<T extends string> {
  value: T;
  label: ReactNode;
}

export function Segmented<T extends string>({ value, choices, onChange, label }: { value: T; choices: Choice<T>[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {choices.map((c) => (
        <button key={c.value} type="button" aria-pressed={c.value === value} onClick={() => onChange(c.value)}>
          {c.label}
        </button>
      ))}
    </div>
  );
}

export function Chips<T extends string>({ value, choices, onChange, label }: { value: T | null; choices: Choice<T>[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="chips" role="group" aria-label={label}>
      {choices.map((c) => (
        <button key={c.value} type="button" className="chip" aria-pressed={c.value === value} onClick={() => onChange(c.value)}>
          {c.label}
        </button>
      ))}
    </div>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

/** Two taps to delete: the first arms the button, the second confirms. */
export function DeleteButton({ onConfirm, label = 'Borrar', confirmLabel = 'Toca otra vez para borrar' }: { onConfirm: () => void; label?: string; confirmLabel?: string }) {
  const [armed, setArmed] = useState(false);
  return (
    <button
      type="button"
      className={`btn btn-danger ${armed ? 'armed' : ''}`}
      onClick={() => (armed ? onConfirm() : setArmed(true))}
      onBlur={() => setArmed(false)}
    >
      {armed ? confirmLabel : label}
    </button>
  );
}

export function Errors({ errors }: { errors: string[] }) {
  if (errors.length === 0) return null;
  return (
    <ul className="errors" role="alert">
      {errors.map((e) => (
        <li key={e}>{e}</li>
      ))}
    </ul>
  );
}

export function Empty({ text, to, cta }: { text: string; to?: string; cta?: string }) {
  return (
    <div className="empty">
      <p>{text}</p>
      {to && cta && (
        <Link className="btn btn-secondary" to={to}>
          {cta}
        </Link>
      )}
    </div>
  );
}

export function Loading() {
  return <p className="muted loading">Cargando…</p>;
}
