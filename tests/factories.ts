import type { Account, Investment, Subscription, Transaction } from '../src/domain/types';

let n = 0;
const id = () => `id-${++n}`;

export function account(over: Partial<Account> = {}): Account {
  return { id: id(), name: 'Cuenta', kind: 'checking', openingBalance: 0, archived: false, createdAt: '2026-01-01T00:00:00Z', ...over };
}

export function tx(over: Partial<Transaction> = {}): Transaction {
  return {
    id: id(), type: 'expense', amount: 1000, date: '2026-12-01', accountId: 'a1', toAccountId: null,
    category: 'groceries', note: '', subscriptionId: null,
    createdAt: `2026-12-01T00:00:0${n % 10}Z`, updatedAt: '2026-12-01T00:00:00Z', ...over,
  };
}

export function sub(over: Partial<Subscription> = {}): Subscription {
  return {
    id: id(), name: 'Netflix', amount: 1299, period: 'monthly', nextCharge: '2026-12-15', category: 'subscriptions',
    accountId: 'a1', active: true, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z', ...over,
  };
}

export function investment(over: Partial<Investment> = {}): Investment {
  return {
    id: id(), name: 'MSCI World', kind: 'etf', invested: 100000, value: 110000, note: '', valuedOn: '2026-12-01',
    createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z', ...over,
  };
}
