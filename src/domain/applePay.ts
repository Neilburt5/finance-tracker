import { isIsoDay } from './dates';
import { parseMoney } from './money';
import type { Cents, IsoDay } from './types';

/**
 * The iPhone Shortcuts automation appends one line per Apple Pay payment to a text file:
 *   2026-12-09T19:45:00+01:00|12,50 €|Mercadona|Visa
 * date | amount | merchant | card (card optional). Tabs or ';' also work as separators.
 */
export interface ApplePayItem {
  /** The whole line, trimmed: identifies the payment so it is never imported twice. */
  key: string;
  date: IsoDay;
  amount: Cents;
  merchant: string;
  card: string;
}

export interface ApplePayParse {
  items: ApplePayItem[];
  /** Lines that could not be read (bad date or amount). */
  invalid: string[];
}

function parseDate(text: string): IsoDay | null {
  const t = text.trim();
  const iso = t.slice(0, 10);
  if (isIsoDay(iso)) return iso;
  // 9/12/2026 or 09-12-2026, optionally followed by a time.
  const m = t.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/);
  if (m) {
    const day = `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
    if (isIsoDay(day)) return day;
  }
  return null;
}

function parseAmount(text: string): Cents | null {
  // Shortcuts may give "12,50 €", "€12.50", "EUR 12,50" or "12.5".
  const cleaned = text.replace(/eur|€/gi, '').replace(/[\s\u00a0]/g, '');
  const cents = parseMoney(cleaned, true);
  return cents === null ? null : Math.abs(cents);
}

function splitLine(line: string): string[] {
  const sep = line.includes('|') ? '|' : line.includes('\t') ? '\t' : ';';
  return line.split(sep).map((p) => p.trim());
}

export function parseApplePayFile(text: string): ApplePayParse {
  const items: ApplePayItem[] = [];
  const invalid: string[] = [];
  const seen = new Set<string>();
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line === '') continue;
    const [dateText = '', amountText = '', merchant = '', card = ''] = splitLine(line);
    const date = parseDate(dateText);
    const amount = parseAmount(amountText);
    if (!date || amount === null || amount === 0) {
      invalid.push(line);
      continue;
    }
    if (seen.has(line)) continue;
    seen.add(line);
    items.push({ key: line, date, amount, merchant: merchant || 'Apple Pay', card });
  }
  return { items, invalid };
}

/** "MERCADONA S.A. 1234" -> "mercadona s a" : stable key for merchant rules. */
export function normalizeMerchant(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const KEYWORDS: [string, string[]][] = [
  ['groceries', ['mercadona', 'carrefour', 'lidl', 'aldi', 'dia', 'alcampo', 'eroski', 'consum', 'hipercor', 'supermercado', 'ahorramas', 'bonpreu', 'caprabo', 'froiz', 'gadis', 'condis', 'spar', 'coviran', 'el corte ingles super']],
  ['eating_out', ['restaurante', 'bar', 'cafe', 'cafeteria', 'burger', 'mcdonald', 'kfc', 'telepizza', 'domino', 'glovo', 'just eat', 'uber eats', 'starbucks', 'taberna', 'pizzeria', 'kebab', 'sushi', 'foster', 'vips', 'goiko', 'cerveceria']],
  ['transport', ['repsol', 'cepsa', 'galp', 'shell', 'bp', 'petronor', 'ballenoil', 'plenoil', 'gasolinera', 'renfe', 'metro', 'emt', 'uber', 'cabify', 'bolt', 'free now', 'parking', 'aparcamiento', 'peaje', 'autopista', 'taxi', 'alsa', 'iryo', 'ouigo']],
  ['shopping', ['amazon', 'zara', 'primark', 'mango', 'h m', 'pull bear', 'bershka', 'el corte ingles', 'ikea', 'media markt', 'mediamarkt', 'fnac', 'aliexpress', 'shein', 'leroy merlin', 'action']],
  ['health', ['farmacia', 'clinica', 'dentista', 'optica', 'hospital', 'fisioterapia']],
  ['sport', ['decathlon', 'golf', 'gimnasio', 'gym', 'padel', 'basic fit', 'altafit', 'mcfit']],
  ['subscriptions', ['netflix', 'spotify', 'hbo', 'disney', 'apple com', 'icloud', 'youtube', 'prime video', 'dazn', 'movistar']],
  ['leisure', ['cine', 'yelmo', 'cinesa', 'teatro', 'ticketmaster', 'entradas', 'museo', 'bowling']],
  ['travel', ['ryanair', 'vueling', 'iberia', 'booking', 'airbnb', 'hotel', 'easyjet', 'aena']],
  ['bills', ['endesa', 'iberdrola', 'naturgy', 'vodafone', 'orange', 'digi', 'lowi', 'pepephone', 'canal de isabel']],
];

/**
 * Category for a merchant: a rule the user taught (exact, then partial match),
 * then built-in keywords, else "Otros".
 */
export function suggestCategory(merchant: string, rules: Map<string, string>): string {
  const norm = normalizeMerchant(merchant);
  const exact = rules.get(norm);
  if (exact) return exact;
  for (const [key, category] of rules) {
    if (key.length >= 4 && (norm.startsWith(key) || key.startsWith(norm))) return category;
  }
  const padded = ` ${norm} `;
  for (const [category, words] of KEYWORDS) {
    for (const raw of words) {
      const w = raw.trim();
      // Short words must match a whole word ("dia" must not match "diario"); longer ones a word start.
      if (padded.includes(w.length < 4 ? ` ${w} ` : ` ${w}`)) return category;
    }
  }
  return 'other_expense';
}

/** Title-cases a shouty merchant name for the note: "MERCADONA" -> "Mercadona". */
export function prettyMerchant(name: string): string {
  if (name !== name.toUpperCase()) return name.trim();
  return name
    .toLowerCase()
    .replace(/(^|\s|[-/])\p{L}/gu, (m) => m.toUpperCase())
    .trim();
}
