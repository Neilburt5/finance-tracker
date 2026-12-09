import { monthKey } from './dates';
import type { Cents, Transaction } from './types';

export interface CategoryTotal {
  category: string;
  total: Cents;
  count: number;
}

export interface MonthSummary {
  month: string;
  income: Cents;
  expense: Cents;
  /** income - expense */
  net: Cents;
  /** net / income, null when there is no income. */
  savingsRate: number | null;
  /** Expenses by category, largest first. */
  expenseByCategory: CategoryTotal[];
  incomeByCategory: CategoryTotal[];
  count: number;
}

export function transactionsInMonth(transactions: Transaction[], month: string): Transaction[] {
  return transactions.filter((t) => monthKey(t.date) === month);
}

function groupByCategory(transactions: Transaction[]): CategoryTotal[] {
  const map = new Map<string, CategoryTotal>();
  for (const t of transactions) {
    const key = t.category ?? 'none';
    const entry = map.get(key) ?? { category: key, total: 0, count: 0 };
    entry.total += t.amount;
    entry.count += 1;
    map.set(key, entry);
  }
  return [...map.values()].sort((a, b) => b.total - a.total || a.category.localeCompare(b.category));
}

/** Transfers between own accounts are neither income nor expense. */
export function summarizeMonth(transactions: Transaction[], month: string): MonthSummary {
  const inMonth = transactionsInMonth(transactions, month);
  const expenses = inMonth.filter((t) => t.type === 'expense');
  const incomes = inMonth.filter((t) => t.type === 'income');
  const income = incomes.reduce((s, t) => s + t.amount, 0);
  const expense = expenses.reduce((s, t) => s + t.amount, 0);
  const net = income - expense;
  return {
    month,
    income,
    expense,
    net,
    savingsRate: income > 0 ? net / income : null,
    expenseByCategory: groupByCategory(expenses),
    incomeByCategory: groupByCategory(incomes),
    count: inMonth.length,
  };
}

/** Newest first; same day ordered by creation time, newest first. */
export function sortTransactions(transactions: Transaction[]): Transaction[] {
  return [...transactions].sort(
    (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt),
  );
}

export interface DayGroup {
  date: string;
  transactions: Transaction[];
}

export function groupByDay(transactions: Transaction[]): DayGroup[] {
  const groups: DayGroup[] = [];
  for (const t of sortTransactions(transactions)) {
    const last = groups[groups.length - 1];
    if (last && last.date === t.date) last.transactions.push(t);
    else groups.push({ date: t.date, transactions: [t] });
  }
  return groups;
}
