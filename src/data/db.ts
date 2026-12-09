import Dexie, { type Table } from 'dexie';
import type { Account, Investment, Subscription, Transaction } from '../domain/types';

export const DB_NAME = 'finance-tracker';

export class FinanceDatabase extends Dexie {
  accounts!: Table<Account, string>;
  transactions!: Table<Transaction, string>;
  subscriptions!: Table<Subscription, string>;
  investments!: Table<Investment, string>;

  constructor(name: string = DB_NAME) {
    super(name);
    // Schema changes always add a new version(n) block; never edit an existing one.
    this.version(1).stores({
      accounts: 'id, kind',
      transactions: 'id, date, accountId, toAccountId, category, subscriptionId',
      subscriptions: 'id, nextCharge',
      investments: 'id',
    });
  }
}

export const db = new FinanceDatabase();
