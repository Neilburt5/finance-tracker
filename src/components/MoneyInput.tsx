import { useId } from 'react';

/** Big amount field with the decimal keypad on iPhone. Keeps the raw text; parsing happens on save. */
export function MoneyInput({ value, onChange, label, autoFocus, big }: { value: string; onChange: (v: string) => void; label: string; autoFocus?: boolean; big?: boolean }) {
  const id = useId();
  return (
    <div className={`money-input ${big ? 'big' : ''}`}>
      <label htmlFor={id} className="field-label">{label}</label>
      <div className="money-input-row">
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          placeholder="0,00"
          value={value}
          autoFocus={autoFocus}
          onChange={(e) => onChange(e.target.value)}
        />
        <span aria-hidden="true">€</span>
      </div>
    </div>
  );
}
