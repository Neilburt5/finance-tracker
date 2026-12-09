import { describe, expect, it } from 'vitest';
import { buildSheets } from '../src/services/excelExport';
import { account, investment, sub, tx } from './factories';

describe('buildSheets', () => {
  it('builds one row per record with euros as numbers', () => {
    const a1 = account({ id: 'a1', name: 'BBVA', openingBalance: 10000 });
    const sheets = buildSheets({
      accounts: [a1],
      transactions: [tx({ amount: 1250, accountId: 'a1' }), tx({ type: 'income', amount: 5000, accountId: 'a1', category: 'salary', date: '2026-12-02' })],
      subscriptions: [sub({ amount: 12000, period: 'yearly' })],
      investments: [investment({ invested: 1000, value: 1250 })],
    });
    expect(sheets.MOVIMIENTOS[0]).toMatchObject({ Fecha: '2026-12-02', Tipo: 'Ingreso', Importe: 50, 'Importe con signo': 50 });
    expect(sheets.MOVIMIENTOS[1]).toMatchObject({ Tipo: 'Gasto', Categoría: 'Supermercado', 'Importe con signo': -12.5, Cuenta: 'BBVA' });
    expect(sheets.CUENTAS[0]).toMatchObject({ 'Saldo actual': 137.5 });
    expect(sheets.SUSCRIPCIONES[0]).toMatchObject({ 'Equivalente mensual': 10 });
    expect(sheets.INVERSIONES[0]).toMatchObject({ Ganancia: 2.5, 'Rentabilidad %': 25 });
  });
});
