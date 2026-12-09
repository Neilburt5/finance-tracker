import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../data/db';
import type { Account, Investment, Subscription, Transaction } from '../domain/types';

export interface FinanceData {
  accounts: Account[];
  transactions: Transaction[];
  subscriptions: Subscription[];
  investments: Investment[];
}

/**
 * Everything, live. A personal ledger is a few thousand rows at most, so
 * loading it all and computing in memory is simpler and fast enough.
 * Returns undefined while the first read is in flight.
 */
export function useFinanceData(): FinanceData | undefined {
  return useLiveQuery(async () => {
    const [accounts, transactions, subscriptions, investments] = await Promise.all([
      db.accounts.toArray(),
      db.transactions.toArray(),
      db.subscriptions.toArray(),
      db.investments.toArray(),
    ]);
    accounts.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    subscriptions.sort((a, b) => a.nextCharge.localeCompare(b.nextCharge));
    investments.sort((a, b) => b.value - a.value);
    return { accounts, transactions, subscriptions, investments };
  }, []);
}
