import { isValidCategory } from './categories';
import { isIsoDay } from './dates';
import type { Account, Investment, Subscription, Transaction } from './types';

export type Errors = string[];

const MAX_CENTS = 100_000_000_00; // 100 M€: anything above is a typo.

function checkAmount(amount: number, errors: Errors, label = 'El importe', allowZero = false) {
  if (!Number.isInteger(amount)) errors.push(`${label} no es válido.`);
  else if (amount < 0 || (!allowZero && amount === 0)) errors.push(`${label} tiene que ser mayor que 0.`);
  else if (amount > MAX_CENTS) errors.push(`${label} es demasiado grande.`);
}

export type TransactionDraft = Pick<
  Transaction,
  'type' | 'amount' | 'date' | 'accountId' | 'toAccountId' | 'category' | 'note'
>;

export function validateTransaction(draft: TransactionDraft, accountIds: Set<string>): Errors {
  const errors: Errors = [];
  checkAmount(draft.amount, errors);
  if (!isIsoDay(draft.date)) errors.push('La fecha no es válida.');
  if (!accountIds.has(draft.accountId)) errors.push('Elige una cuenta.');
  if (draft.type === 'transfer') {
    if (!draft.toAccountId || !accountIds.has(draft.toAccountId)) errors.push('Elige la cuenta de destino.');
    else if (draft.toAccountId === draft.accountId) errors.push('Origen y destino tienen que ser cuentas distintas.');
  } else if (!draft.category || !isValidCategory(draft.category, draft.type)) {
    errors.push('Elige una categoría.');
  }
  if (draft.note.length > 200) errors.push('La nota es demasiado larga.');
  return errors;
}

export function validateAccount(draft: Pick<Account, 'name' | 'openingBalance'>): Errors {
  const errors: Errors = [];
  if (draft.name.trim() === '') errors.push('Ponle un nombre a la cuenta.');
  if (!Number.isInteger(draft.openingBalance) || Math.abs(draft.openingBalance) > MAX_CENTS) {
    errors.push('El saldo inicial no es válido.');
  }
  return errors;
}

export function validateSubscription(
  draft: Pick<Subscription, 'name' | 'amount' | 'nextCharge' | 'category' | 'accountId'>,
  accountIds: Set<string>,
): Errors {
  const errors: Errors = [];
  if (draft.name.trim() === '') errors.push('Ponle un nombre.');
  checkAmount(draft.amount, errors);
  if (!isIsoDay(draft.nextCharge)) errors.push('La fecha del próximo cobro no es válida.');
  if (!isValidCategory(draft.category, 'expense')) errors.push('Elige una categoría.');
  if (!accountIds.has(draft.accountId)) errors.push('Elige la cuenta donde se cobra.');
  return errors;
}

export function validateInvestment(draft: Pick<Investment, 'name' | 'invested' | 'value'>): Errors {
  const errors: Errors = [];
  if (draft.name.trim() === '') errors.push('Ponle un nombre.');
  checkAmount(draft.invested, errors, 'Lo aportado', true);
  checkAmount(draft.value, errors, 'El valor actual', true);
  return errors;
}
