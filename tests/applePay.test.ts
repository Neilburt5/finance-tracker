import { describe, expect, it } from 'vitest';
import { normalizeMerchant, parseApplePayFile, parseShortcutDate, prettyMerchant, suggestCategory } from '../src/domain/applePay';

describe('parseApplePayFile', () => {
  it('reads the shortcut format in its usual variants', () => {
    const text = [
      '2026-12-09T19:45:00+01:00|12,50 €|MERCADONA|Visa',
      '2026-12-08T09:10:00+01:00|€3.20|Starbucks',
      '09/12/2026 13:00;1.234,56 EUR;Apple Store;Mastercard',
      '2026-12-07\t4,99\tSpotify',
      '',
      'basura sin formato',
      '2026-12-09|0,00 €|Prueba',
    ].join('\n');
    const { items, invalid } = parseApplePayFile(text);
    expect(items.map((i) => [i.date, i.amount, i.merchant, i.card])).toEqual([
      ['2026-12-09', 1250, 'MERCADONA', 'Visa'],
      ['2026-12-08', 320, 'Starbucks', ''],
      ['2026-12-09', 123456, 'Apple Store', 'Mastercard'],
      ['2026-12-07', 499, 'Spotify', ''],
    ]);
    expect(invalid).toHaveLength(2);
  });

  it('silently skips test runs without a payment', () => {
    const { items, invalid } = parseApplePayFile('2026-12-10|15,00 €|Mercadona|Revolut Mastercard\n2026-12-13|||\n2026-12-13|||');
    expect(items).toHaveLength(1);
    expect(invalid).toEqual([]);
  });

  it('handles non-breaking spaces, CRLF and duplicate lines', () => {
    const line = '2026-12-09T10:00:00+01:00|8,40 €|Lidl';
    const { items } = parseApplePayFile(`${line}\r\n${line}\r\n`);
    expect(items).toHaveLength(1);
    expect(items[0].amount).toBe(840);
  });

  it('uses the whole line as key so two equal payments at different times both count', () => {
    const { items } = parseApplePayFile('2026-12-09T10:00:00|2,00|Bar Pepe\n2026-12-09T11:00:00|2,00|Bar Pepe');
    expect(items).toHaveLength(2);
  });

  it('missing merchant falls back to Apple Pay; negative amounts are taken as their absolute value', () => {
    const { items } = parseApplePayFile('2026-12-09|-5,00|');
    expect(items[0]).toMatchObject({ merchant: 'Apple Pay', amount: 500 });
  });
});

describe('merchant categories', () => {
  it('normalizes names', () => {
    expect(normalizeMerchant('MERCADONA, S.A. 1234')).toBe('mercadona s a');
    expect(normalizeMerchant('Cafetería Ñandú')).toBe('cafeteria nandu');
  });

  it('suggests from built-in keywords', () => {
    const none = new Map<string, string>();
    expect(suggestCategory('MERCADONA S.A.', none)).toBe('groceries');
    expect(suggestCategory('REPSOL E.S. 2231', none)).toBe('transport');
    expect(suggestCategory('Bar Pepe', none)).toBe('eating_out');
    expect(suggestCategory('Diario de Sevilla', none)).toBe('other_expense'); // "dia" must be a whole word
    expect(suggestCategory('DIA %', none)).toBe('groceries');
    expect(suggestCategory('Decathlon Madrid', none)).toBe('sport');
    expect(suggestCategory('Tienda rara', none)).toBe('other_expense');
  });

  it('rules the user taught win over keywords and match similar names', () => {
    const rules = new Map([['mercadona', 'eating_out'], ['club de golf retamares', 'sport']]);
    expect(suggestCategory('Mercadona', rules)).toBe('eating_out');
    expect(suggestCategory('CLUB DE GOLF RETAMARES SL', rules)).toBe('sport');
  });

  it('prettifies shouty names only', () => {
    expect(prettyMerchant('MERCADONA S.A.')).toBe('Mercadona S.a.');
    expect(prettyMerchant('Bar Pepe')).toBe('Bar Pepe');
  });
});

describe('parseShortcutDate', () => {
  it.each([
    ['2026-12-13T16:50:00+01:00', '2026-12-13'],
    ['13/12/2026', '2026-12-13'],
    ['13/12/26', '2026-12-13'],
    ['13/12/26, 16:50', '2026-12-13'],
    ['13 dic 2026', '2026-12-13'],
    ['13 dic. 2026, 16:50', '2026-12-13'],
    ['13 de diciembre de 2026', '2026-12-13'],
    ['1 de septiembre de 2026 a las 9:05', '2026-09-01'],
    ['Dec 13, 2026', '2026-12-13'],
    ['13 Dec 2026', '2026-12-13'],
  ])('%s', (input, day) => expect(parseShortcutDate(input)).toBe(day));

  it.each(['', 'hoy', '31/02/2026', '13 xyz 2026'])('rejects %s', (input) => expect(parseShortcutDate(input)).toBeNull());
});
