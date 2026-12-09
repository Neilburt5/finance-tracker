import { describe, expect, it } from 'vitest';
import { groupByDay, summarizeMonth } from '../src/domain/monthly';
import { tx } from './factories';

describe('summarizeMonth', () => {
  const txs = [
    tx({ type: 'income', amount: 200000, category: 'salary', date: '2026-12-01' }),
    tx({ amount: 30000, category: 'groceries', date: '2026-12-03' }),
    tx({ amount: 10000, category: 'groceries', date: '2026-12-10' }),
    tx({ amount: 50000, category: 'home', date: '2026-12-02' }),
    tx({ type: 'transfer', amount: 99999, category: null, toAccountId: 'a2', date: '2026-12-05' }),
    tx({ amount: 777, category: 'leisure', date: '2026-11-30' }),
  ];

  it('excludes transfers and other months', () => {
    const s = summarizeMonth(txs, '2026-12');
    expect(s.income).toBe(200000);
    expect(s.expense).toBe(90000);
    expect(s.net).toBe(110000);
    expect(s.savingsRate).toBeCloseTo(0.55);
    expect(s.count).toBe(5);
  });

  it('groups expenses by category, largest first', () => {
    const s = summarizeMonth(txs, '2026-12');
    expect(s.expenseByCategory.map((c) => [c.category, c.total, c.count])).toEqual([
      ['home', 50000, 1],
      ['groceries', 40000, 2],
    ]);
  });

  it('no income -> no savings rate', () => {
    expect(summarizeMonth([tx({ date: '2026-12-01' })], '2026-12').savingsRate).toBeNull();
  });

  it('groups by day newest first', () => {
    const groups = groupByDay(txs.filter((t) => t.date.startsWith('2026-12')));
    expect(groups.map((g) => g.date)).toEqual(['2026-12-10', '2026-12-05', '2026-12-03', '2026-12-02', '2026-12-01']);
  });
});
