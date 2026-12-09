import type { Account, Cents, Investment, Transaction } from './types';

/** Effect of one movement on one account. Transfers move money out of one and into another. */
export function effectOn(accountId: string, tx: Transaction): Cents {
  switch (tx.type) {
    case 'income':
      return tx.accountId === accountId ? tx.amount : 0;
    case 'expense':
      return tx.accountId === accountId ? -tx.amount : 0;
    case 'transfer': {
      let effect = 0;
      if (tx.accountId === accountId) effect -= tx.amount;
      if (tx.toAccountId === accountId) effect += tx.amount;
      return effect;
    }
  }
}

/** Current balance of every account: opening balance plus all its movements. Derived, never stored. */
export function accountBalances(accounts: Account[], transactions: Transaction[]): Map<string, Cents> {
  const balances = new Map<string, Cents>(accounts.map((a) => [a.id, a.openingBalance]));
  for (const tx of transactions) {
    if (balances.has(tx.accountId)) {
      balances.set(tx.accountId, balances.get(tx.accountId)! + effectOn(tx.accountId, tx));
    }
    if (tx.type === 'transfer' && tx.toAccountId && tx.toAccountId !== tx.accountId && balances.has(tx.toAccountId)) {
      balances.set(tx.toAccountId, balances.get(tx.toAccountId)! + effectOn(tx.toAccountId, tx));
    }
  }
  return balances;
}

export interface InvestmentTotals {
  invested: Cents;
  value: Cents;
  gain: Cents;
  /** Gain over invested. null when nothing is invested. */
  gainRatio: number | null;
}

export function investmentGain(inv: Pick<Investment, 'invested' | 'value'>): InvestmentTotals {
  const gain = inv.value - inv.invested;
  return {
    invested: inv.invested,
    value: inv.value,
    gain,
    gainRatio: inv.invested > 0 ? gain / inv.invested : null,
  };
}

export function investmentTotals(investments: Investment[]): InvestmentTotals {
  const invested = investments.reduce((s, i) => s + i.invested, 0);
  const value = investments.reduce((s, i) => s + i.value, 0);
  return investmentGain({ invested, value });
}

export interface NetWorth {
  /** Money in checking and cash accounts. */
  liquid: Cents;
  /** Money in savings accounts. */
  savings: Cents;
  investments: Cents;
  total: Cents;
}

export function netWorth(accounts: Account[], transactions: Transaction[], investments: Investment[]): NetWorth {
  const balances = accountBalances(accounts, transactions);
  let liquid = 0;
  let savings = 0;
  for (const account of accounts) {
    const balance = balances.get(account.id) ?? 0;
    if (account.kind === 'savings') savings += balance;
    else liquid += balance;
  }
  const inv = investmentTotals(investments).value;
  return { liquid, savings, investments: inv, total: liquid + savings + inv };
}
