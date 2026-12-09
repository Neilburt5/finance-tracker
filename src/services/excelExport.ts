import { utils, write } from 'xlsx';
import type { BackupData } from '../domain/backup';
import { accountBalances, investmentGain } from '../domain/balances';
import { categoryLabel } from '../domain/categories';
import { ACCOUNT_KIND_LABELS, INVESTMENT_KIND_LABELS, PERIOD_LABELS, TYPE_LABELS } from '../domain/labels';
import { sortTransactions } from '../domain/monthly';
import { monthlyEquivalent } from '../domain/subscriptions';

export const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
/** Fixed name so the user can choose "Replace" in Files. */
export const EXPORT_FILENAME = 'mis-finanzas.xlsx';

type Cell = string | number | null;
type Row = Record<string, Cell>;

/** Cents -> euros with 2 decimals, as a number Excel can sum. */
const eur = (cents: number) => Math.round(cents) / 100;

/**
 * One row = one record. Amounts in euros as numbers; signed amount column so
 * a pivot table over MOVIMIENTOS gives the net directly.
 */
export function buildSheets(data: BackupData): Record<string, Row[]> {
  const accountName = new Map(data.accounts.map((a) => [a.id, a.name]));
  const balances = accountBalances(data.accounts, data.transactions);

  const movements = sortTransactions(data.transactions).map((t) => ({
    Fecha: t.date,
    Tipo: TYPE_LABELS[t.type],
    Categoría: t.type === 'transfer' ? null : categoryLabel(t.category),
    Importe: eur(t.amount),
    'Importe con signo': t.type === 'expense' ? -eur(t.amount) : t.type === 'income' ? eur(t.amount) : 0,
    Cuenta: accountName.get(t.accountId) ?? null,
    'Cuenta destino': t.toAccountId ? accountName.get(t.toAccountId) ?? null : null,
    Nota: t.note || null,
    'Desde suscripción': t.subscriptionId ? 1 : 0,
    'Desde Apple Pay': t.importKey ? 1 : 0,
    ID: t.id,
  }));

  const accounts = data.accounts.map((a) => ({
    Cuenta: a.name,
    Tipo: ACCOUNT_KIND_LABELS[a.kind],
    'Saldo inicial': eur(a.openingBalance),
    'Saldo actual': eur(balances.get(a.id) ?? 0),
    Archivada: a.archived ? 1 : 0,
    ID: a.id,
  }));

  const subscriptions = data.subscriptions.map((s) => ({
    Nombre: s.name,
    Importe: eur(s.amount),
    Periodicidad: PERIOD_LABELS[s.period],
    'Equivalente mensual': eur(monthlyEquivalent(s)),
    'Próximo cobro': s.nextCharge,
    Categoría: categoryLabel(s.category),
    Cuenta: accountName.get(s.accountId) ?? null,
    Activa: s.active ? 1 : 0,
    ID: s.id,
  }));

  const investments = data.investments.map((i) => {
    const g = investmentGain(i);
    return {
      Nombre: i.name,
      Tipo: INVESTMENT_KIND_LABELS[i.kind],
      Aportado: eur(i.invested),
      'Valor actual': eur(i.value),
      Ganancia: eur(g.gain),
      'Rentabilidad %': g.gainRatio === null ? null : Math.round(g.gainRatio * 10000) / 100,
      'Valorado el': i.valuedOn,
      Nota: i.note || null,
      ID: i.id,
    };
  });

  return { MOVIMIENTOS: movements, CUENTAS: accounts, SUSCRIPCIONES: subscriptions, INVERSIONES: investments };
}

export function buildWorkbookBlob(data: BackupData): Blob {
  const wb = utils.book_new();
  for (const [name, rows] of Object.entries(buildSheets(data))) {
    utils.book_append_sheet(wb, utils.json_to_sheet(rows), name);
  }
  const bytes = write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
  return new Blob([bytes], { type: XLSX_MIME });
}
