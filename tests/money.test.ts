import { describe, expect, it } from 'vitest';
import { centsToInput, formatMoney, formatSigned, parseMoney } from '../src/domain/money';

describe('parseMoney', () => {
  it.each([
    ['12', 1200], ['12,5', 1250], ['12,50', 1250], ['12.50', 1250], ['1.234,56', 123456],
    ['1,234.56', 123456], ['1.234', 123400], ['0,99', 99], [' 7 € ', 700], ['1.000.000', 100000000],
  ])('%s -> %i', (input, cents) => expect(parseMoney(input)).toBe(cents));

  it.each(['', 'abc', '12,3,4x', '-'])('rejects %s', (input) => expect(parseMoney(input)).toBeNull());

  it('negatives only when allowed', () => {
    expect(parseMoney('-5')).toBeNull();
    expect(parseMoney('-5,25', true)).toBe(-525);
  });
});

describe('format', () => {
  it('formats euros in Spanish', () => {
    expect(formatMoney(123456).replace(/\s/g, ' ')).toBe('1.234,56 €');
    expect(formatMoney(1000).replace(/\s/g, ' ')).toBe('10,00 €');
  });
  it('signed', () => {
    expect(formatSigned(500).startsWith('+')).toBe(true);
    expect(formatSigned(-500).startsWith('−')).toBe(true);
  });
  it('input round trip', () => {
    expect(centsToInput(1250)).toBe('12,50');
    expect(parseMoney(centsToInput(123405))).toBe(123405);
  });
});
