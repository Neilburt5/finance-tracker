import { describe, expect, it } from 'vitest';
import { accountBalances, investmentTotals, netWorth } from '../src/domain/balances';
import { account, investment, tx } from './factories';

describe('balances', () => {
  const a1 = account({ id: 'a1', openingBalance: 100000 });
  const a2 = account({ id: 'a2', kind: 'savings', openingBalance: 0 });

  it('applies income, expense and transfers', () => {
    const txs = [
      tx({ type: 'income', amount: 200000, accountId: 'a1', category: 'salary' }),
      tx({ type: 'expense', amount: 5000, accountId: 'a1' }),
      tx({ type: 'transfer', amount: 50000, accountId: 'a1', toAccountId: 'a2', category: null }),
    ];
    const b = accountBalances([a1, a2], txs);
    expect(b.get('a1')).toBe(100000 + 200000 - 5000 - 50000);
    expect(b.get('a2')).toBe(50000);
  });

  it('ignores movements of unknown accounts', () => {
    const b = accountBalances([a1], [tx({ accountId: 'zz' })]);
    expect(b.get('a1')).toBe(100000);
  });

  it('net worth splits liquid, savings and investments; transfers do not change the total', () => {
    const txs = [tx({ type: 'transfer', amount: 30000, accountId: 'a1', toAccountId: 'a2', category: null })];
    const nw = netWorth([a1, a2], txs, [investment({ invested: 1000, value: 1500 })]);
    expect(nw).toEqual({ liquid: 70000, savings: 30000, investments: 1500, total: 101500 });
  });

  it('investment totals and gain ratio', () => {
    const t = investmentTotals([investment({ invested: 100000, value: 110000 }), investment({ invested: 50000, value: 40000 })]);
    expect(t.gain).toBe(0);
    expect(t.gainRatio).toBe(0);
    expect(investmentTotals([]).gainRatio).toBeNull();
  });
});
