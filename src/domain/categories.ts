/** Fixed category catalog. Ids are stored in the data, labels can change freely. */
export interface Category {
  id: string;
  label: string;
  icon: string;
  kind: 'expense' | 'income';
}

export const EXPENSE_CATEGORIES: Category[] = [
  { id: 'groceries', label: 'Supermercado', icon: '🛒', kind: 'expense' },
  { id: 'eating_out', label: 'Restaurantes', icon: '🍽️', kind: 'expense' },
  { id: 'transport', label: 'Transporte', icon: '🚗', kind: 'expense' },
  { id: 'home', label: 'Vivienda', icon: '🏠', kind: 'expense' },
  { id: 'bills', label: 'Facturas', icon: '💡', kind: 'expense' },
  { id: 'subscriptions', label: 'Suscripciones', icon: '🔁', kind: 'expense' },
  { id: 'leisure', label: 'Ocio', icon: '🎟️', kind: 'expense' },
  { id: 'shopping', label: 'Compras', icon: '🛍️', kind: 'expense' },
  { id: 'health', label: 'Salud', icon: '💊', kind: 'expense' },
  { id: 'sport', label: 'Deporte', icon: '⛳', kind: 'expense' },
  { id: 'travel', label: 'Viajes', icon: '✈️', kind: 'expense' },
  { id: 'gifts', label: 'Regalos', icon: '🎁', kind: 'expense' },
  { id: 'education', label: 'Formación', icon: '📚', kind: 'expense' },
  { id: 'other_expense', label: 'Otros', icon: '•', kind: 'expense' },
];

export const INCOME_CATEGORIES: Category[] = [
  { id: 'salary', label: 'Nómina', icon: '💼', kind: 'income' },
  { id: 'extra', label: 'Extra', icon: '➕', kind: 'income' },
  { id: 'refund', label: 'Devolución', icon: '↩️', kind: 'income' },
  { id: 'investment_income', label: 'Inversiones', icon: '📈', kind: 'income' },
  { id: 'gift_income', label: 'Regalo', icon: '🎁', kind: 'income' },
  { id: 'other_income', label: 'Otros', icon: '•', kind: 'income' },
];

const byId = new Map([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES].map((c) => [c.id, c]));

export function getCategory(id: string | null): Category | undefined {
  return id ? byId.get(id) : undefined;
}

export function categoryLabel(id: string | null): string {
  return getCategory(id)?.label ?? 'Sin categoría';
}

export function isValidCategory(id: string, kind: 'expense' | 'income'): boolean {
  return byId.get(id)?.kind === kind;
}
