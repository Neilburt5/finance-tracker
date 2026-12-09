/**
 * Domain types. Money is always stored as integer cents (EUR) so sums never
 * suffer from floating point errors. Dates are local calendar days 'YYYY-MM-DD'.
 */

export type Cents = number;
export type IsoDay = string;

export type AccountKind = 'checking' | 'savings' | 'cash' | 'other';

export interface Account {
  id: string;
  name: string;
  kind: AccountKind;
  /** Balance the account had before the first movement recorded in the app. */
  openingBalance: Cents;
  archived: boolean;
  createdAt: string;
}

export type TransactionType = 'expense' | 'income' | 'transfer';

export interface Transaction {
  id: string;
  type: TransactionType;
  /** Always positive. The type decides the sign. */
  amount: Cents;
  date: IsoDay;
  accountId: string;
  /** Only for transfers: the destination account. */
  toAccountId: string | null;
  /** Category id. null for transfers. */
  category: string | null;
  note: string;
  /** Set when the movement was created from a subscription charge. */
  subscriptionId: string | null;
  /** Set when imported from Apple Pay: the source line, so it is never imported twice. */
  importKey?: string | null;
  createdAt: string;
  updatedAt: string;
}

export type SubscriptionPeriod = 'weekly' | 'monthly' | 'quarterly' | 'yearly';

export interface Subscription {
  id: string;
  name: string;
  amount: Cents;
  period: SubscriptionPeriod;
  /** Next day the charge is expected. */
  nextCharge: IsoDay;
  /** Day of the month it is charged (1-31), so 31 Jan -> 28 Feb -> 31 Mar. */
  billingDay?: number;
  category: string;
  accountId: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export type InvestmentKind = 'etf' | 'fund' | 'stock' | 'crypto' | 'deposit' | 'other';

export interface Investment {
  id: string;
  name: string;
  kind: InvestmentKind;
  /** Total money put in (contributions minus withdrawals). */
  invested: Cents;
  /** Current market value, updated by hand. */
  value: Cents;
  note: string;
  /** Day the value was last updated. */
  valuedOn: IsoDay;
  createdAt: string;
  updatedAt: string;
}

/** Category the user chose for a merchant, applied to future imports. */
export interface MerchantRule {
  /** normalizeMerchant(name) */
  merchant: string;
  category: string;
  updatedAt: string;
}
