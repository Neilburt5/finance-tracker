import { describe, expect, it } from 'vitest';
import { validateTransaction } from '../src/domain/validation';

const ids = new Set(['a1', 'a2']);
const base = { type: 'expense' as const, amount: 100, date: '2026-12-09', accountId: 'a1', toAccountId: null, category: 'groceries', note: '' };

describe('validateTransaction', () => {
  it('accepts a valid expense', () => expect(validateTransaction(base, ids)).toEqual([]));
  it('requires a positive amount', () => expect(validateTransaction({ ...base, amount: 0 }, ids)).toHaveLength(1));
  it('category must match the type', () => {
    expect(validateTransaction({ ...base, category: 'salary' }, ids)).toHaveLength(1);
    expect(validateTransaction({ ...base, type: 'income', category: 'salary' }, ids)).toEqual([]);
  });
  it('transfers need two different accounts', () => {
    expect(validateTransaction({ ...base, type: 'transfer', category: null, toAccountId: 'a1' }, ids)).toHaveLength(1);
    expect(validateTransaction({ ...base, type: 'transfer', category: null, toAccountId: 'a2' }, ids)).toEqual([]);
  });
  it('rejects bad dates', () => expect(validateTransaction({ ...base, date: '2026-13-01' }, ids)).toHaveLength(1));
});
