import type { AccountKind, InvestmentKind, SubscriptionPeriod, TransactionType } from './types';

export const ACCOUNT_KIND_LABELS: Record<AccountKind, string> = {
  checking: 'Cuenta corriente',
  savings: 'Ahorro',
  cash: 'Efectivo',
  other: 'Otra',
};

export const INVESTMENT_KIND_LABELS: Record<InvestmentKind, string> = {
  etf: 'ETF',
  fund: 'Fondo',
  stock: 'Acciones',
  crypto: 'Cripto',
  deposit: 'Depósito',
  other: 'Otra',
};

export const PERIOD_LABELS: Record<SubscriptionPeriod, string> = {
  weekly: 'Semanal',
  monthly: 'Mensual',
  quarterly: 'Trimestral',
  yearly: 'Anual',
};

export const TYPE_LABELS: Record<TransactionType, string> = {
  expense: 'Gasto',
  income: 'Ingreso',
  transfer: 'Transferencia',
};
