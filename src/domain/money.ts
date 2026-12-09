import type { Cents } from './types';

const eur = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: 'always',
});

const eurShort = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 0,
  useGrouping: 'always',
});

/** 123456 -> "1.234,56 €" */
export function formatMoney(cents: Cents): string {
  return eur.format(cents / 100);
}

/** 123456 -> "1.235 €" (for compact places like charts). */
export function formatMoneyShort(cents: Cents): string {
  return eurShort.format(Math.round(cents / 100));
}

/** Adds an explicit sign: "+12,00 €" / "−12,00 €". */
export function formatSigned(cents: Cents): string {
  if (cents === 0) return formatMoney(0);
  const sign = cents > 0 ? '+' : '−';
  return `${sign}${formatMoney(Math.abs(cents))}`;
}

/**
 * Parses what the user typed ("12", "12,5", "1.234,56", "12.50") into cents.
 * Returns null when it is not a number. Accepts negative values only when allowed.
 */
export function parseMoney(input: string, allowNegative = false): Cents | null {
  let text = input.trim().replace(/\s|€/g, '');
  if (text === '') return null;
  let negative = false;
  if (text.startsWith('-') || text.startsWith('−')) {
    negative = true;
    text = text.slice(1);
  }
  if (!/^[\d.,]+$/.test(text)) return null;

  const lastComma = text.lastIndexOf(',');
  const lastDot = text.lastIndexOf('.');
  let normalized: string;
  if (lastComma >= 0 && lastDot >= 0) {
    // The later separator is the decimal one.
    normalized =
      lastComma > lastDot
        ? text.replace(/\./g, '').replace(',', '.')
        : text.replace(/,/g, '');
  } else if (lastComma >= 0) {
    normalized = text.replace(/,/g, (_m, offset: number) => (offset === lastComma ? '.' : ''));
  } else if (lastDot >= 0) {
    // A single dot followed by exactly 3 digits is a thousands separator ("1.234").
    const parts = text.split('.');
    normalized = parts.length === 2 && parts[1].length !== 3 ? text : text.replace(/\./g, '');
  } else {
    normalized = text;
  }

  if (!/^\d+(\.\d+)?$/.test(normalized)) return null;
  const value = Math.round(Number(normalized) * 100);
  if (!Number.isFinite(value)) return null;
  if (negative && !allowNegative) return null;
  return negative ? -value : value;
}

/** Cents -> text for an input field: 1250 -> "12,50". */
export function centsToInput(cents: Cents): string {
  const abs = Math.abs(cents);
  const text = `${Math.floor(abs / 100)},${String(abs % 100).padStart(2, '0')}`;
  return cents < 0 ? `-${text}` : text;
}
