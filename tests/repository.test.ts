import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { buildBackup, parseBackup } from '../src/domain/backup';
import { FinanceDatabase } from '../src/data/db';
import { createRepository, type Repository } from '../src/data/repository';

let repo: Repository;
let counter = 0;

beforeEach(() => {
  repo = createRepository(new FinanceDatabase(`test-${++counter}`));
});

describe('repository', () => {
  it('creates a default account only once', async () => {
    await repo.ensureDefaultAccount();
    await repo.ensureDefaultAccount();
    expect(await repo.db.accounts.count()).toBe(1);
  });

  it('saves and edits a transaction, clearing fields that do not apply', async () => {
    await repo.ensureDefaultAccount();
    const [acc] = await repo.db.accounts.toArray();
    const id = await repo.saveTransaction({ type: 'expense', amount: 500, date: '2026-12-09', accountId: acc.id, toAccountId: 'x', category: 'groceries', note: '  pan ' });
    let t = await repo.db.transactions.get(id);
    expect(t).toMatchObject({ toAccountId: null, note: 'pan', subscriptionId: null });
    await repo.saveTransaction({ id, type: 'income', amount: 700, date: '2026-12-09', accountId: acc.id, toAccountId: null, category: 'salary', note: '' });
    t = await repo.db.transactions.get(id);
    expect(t).toMatchObject({ type: 'income', amount: 700, category: 'salary' });
    expect(await repo.db.transactions.count()).toBe(1);
  });

  it('records a subscription charge and advances the date keeping the billing day', async () => {
    await repo.ensureDefaultAccount();
    const [acc] = await repo.db.accounts.toArray();
    const subId = await repo.saveSubscription({ name: 'Gym', amount: 3500, period: 'monthly', nextCharge: '2026-01-31', category: 'sport', accountId: acc.id, active: true });
    await repo.recordCharge(subId);
    await repo.recordCharge(subId);
    const txs = await repo.db.transactions.toArray();
    expect(txs.map((t) => t.date).sort()).toEqual(['2026-01-31', '2026-02-28']);
    expect(txs.every((t) => t.subscriptionId === subId && t.amount === 3500 && t.category === 'sport')).toBe(true);
    expect((await repo.db.subscriptions.get(subId))?.nextCharge).toBe('2026-03-31');
  });

  it('archives accounts that have movements and deletes empty ones', async () => {
    const used = await repo.saveAccount({ name: 'A', kind: 'checking', openingBalance: 0, archived: false });
    const empty = await repo.saveAccount({ name: 'B', kind: 'cash', openingBalance: 0, archived: false });
    await repo.saveTransaction({ type: 'expense', amount: 1, date: '2026-12-09', accountId: used, toAccountId: null, category: 'groceries', note: '' });
    expect(await repo.deleteOrArchiveAccount(used)).toBe('archived');
    expect(await repo.deleteOrArchiveAccount(empty)).toBe('deleted');
    expect((await repo.db.accounts.get(used))?.archived).toBe(true);
    expect(await repo.db.accounts.get(empty)).toBeUndefined();
  });

  it('backup round trip never overwrites existing records', async () => {
    await repo.ensureDefaultAccount();
    const [acc] = await repo.db.accounts.toArray();
    await repo.saveTransaction({ type: 'expense', amount: 500, date: '2026-12-09', accountId: acc.id, toAccountId: null, category: 'groceries', note: '' });
    await repo.saveInvestment({ name: 'ETF', kind: 'etf', invested: 1000, value: 1100, note: '', valuedOn: '2026-12-09' });
    const text = JSON.stringify(buildBackup(await repo.exportAll()));
    const parsed = parseBackup(text);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    const other = createRepository(new FinanceDatabase(`test-${++counter}`));
    expect(await other.importBackup(parsed.data)).toEqual({ added: 3, skipped: 0 });
    expect(await other.importBackup(parsed.data)).toEqual({ added: 0, skipped: 3 });
  });

  it('rejects broken backups', () => {
    expect(parseBackup('nope').ok).toBe(false);
    expect(parseBackup('{"app":"golf-tracker"}').ok).toBe(false);
    const bad = { app: 'finance-tracker', schemaVersion: 1, accounts: [{ id: 1 }], transactions: [], subscriptions: [], investments: [] };
    expect(parseBackup(JSON.stringify(bad)).ok).toBe(false);
  });
});

describe('Apple Pay import', () => {
  it('imports once, remembers merchant categories and never duplicates', async () => {
    await repo.ensureDefaultAccount();
    const [acc] = await repo.db.accounts.toArray();
    const items = [
      { key: 'l1', date: '2026-12-09', amount: 1250, merchant: 'MERCADONA', card: 'Visa', category: 'groceries' },
      { key: 'l2', date: '2026-12-09', amount: 300, merchant: 'Bar Pepe', card: '', category: 'leisure' },
    ];
    expect(await repo.importApplePay(items, acc.id)).toBe(2);
    expect(await repo.importApplePay(items, acc.id)).toBe(0);
    expect(await repo.importedKeys(['l1', 'l2', 'l3'])).toEqual(new Set(['l1', 'l2']));
    const txs = await repo.db.transactions.toArray();
    expect(txs.find((t) => t.importKey === 'l1')).toMatchObject({ type: 'expense', note: 'Mercadona', category: 'groceries', accountId: acc.id });
    expect((await repo.merchantRules()).get('bar pepe')).toBe('leisure');
  });

  it('backup carries merchant rules and still reads v1 files without them', async () => {
    await repo.db.merchantRules.put({ merchant: 'lidl', category: 'groceries', updatedAt: 'x' });
    const parsed = parseBackup(JSON.stringify(buildBackup(await repo.exportAll())));
    expect(parsed.ok && parsed.data.merchantRules).toEqual([{ merchant: 'lidl', category: 'groceries', updatedAt: 'x' }]);
    const v1 = { app: 'finance-tracker', schemaVersion: 1, accounts: [], transactions: [], subscriptions: [], investments: [] };
    const old = parseBackup(JSON.stringify(v1));
    expect(old.ok && old.data.merchantRules).toEqual([]);
  });
});

describe('schema upgrade', () => {
  it('opens a v1 database with data and keeps it', async () => {
    const Dexie = (await import('dexie')).default;
    const name = `upgrade-${++counter}`;
    const v1 = new Dexie(name);
    v1.version(1).stores({ accounts: 'id, kind', transactions: 'id, date, accountId, toAccountId, category, subscriptionId', subscriptions: 'id, nextCharge', investments: 'id' });
    await v1.table('transactions').add({ id: 't1', type: 'expense', amount: 5, date: '2026-12-01', accountId: 'a', toAccountId: null, category: 'groceries', note: '', subscriptionId: null, createdAt: 'x', updatedAt: 'x' });
    v1.close();
    const upgraded = createRepository(new FinanceDatabase(name));
    expect(await upgraded.db.transactions.count()).toBe(1);
    expect(await upgraded.importedKeys(['zz'])).toEqual(new Set());
  });
});
