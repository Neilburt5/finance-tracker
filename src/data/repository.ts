import type { BackupData } from '../domain/backup';
import { nextChargeAfter } from '../domain/subscriptions';
import type { Account, Investment, IsoDay, Subscription } from '../domain/types';
import type { TransactionDraft } from '../domain/validation';
import { type FinanceDatabase, db as defaultDb } from './db';

const billingDayOf = (sub: Subscription) => sub.billingDay ?? Number(sub.nextCharge.slice(8, 10));
const newId = () => crypto.randomUUID();
const nowIso = () => new Date().toISOString();

/** All persistence goes through here. Created with a db so tests can use a fresh one. */
export function createRepository(db: FinanceDatabase) {
  return {
    db,

    // ---------- Accounts ----------
    async ensureDefaultAccount(): Promise<void> {
      await db.transaction('rw', db.accounts, async () => {
        if ((await db.accounts.count()) === 0) {
          await db.accounts.add({
            id: newId(),
            name: 'Cuenta corriente',
            kind: 'checking',
            openingBalance: 0,
            archived: false,
            createdAt: nowIso(),
          });
        }
      });
    },

    async saveAccount(input: Omit<Account, 'id' | 'createdAt'> & { id?: string }): Promise<string> {
      if (input.id) {
        const existing = await db.accounts.get(input.id);
        if (!existing) throw new Error('La cuenta ya no existe.');
        await db.accounts.put({ ...existing, ...input, id: existing.id });
        return existing.id;
      }
      const id = newId();
      await db.accounts.add({ ...input, id, createdAt: nowIso() });
      return id;
    },

    /** Accounts with movements are archived instead of deleted, so balances never break. */
    async deleteOrArchiveAccount(id: string): Promise<'deleted' | 'archived'> {
      return db.transaction('rw', db.accounts, db.transactions, db.subscriptions, async () => {
        const used =
          (await db.transactions.where('accountId').equals(id).count()) +
          (await db.transactions.where('toAccountId').equals(id).count()) +
          (await db.subscriptions.filter((s) => s.accountId === id).count());
        if (used > 0) {
          await db.accounts.update(id, { archived: true });
          return 'archived';
        }
        await db.accounts.delete(id);
        return 'deleted';
      });
    },

    // ---------- Transactions ----------
    async saveTransaction(draft: TransactionDraft & { id?: string; subscriptionId?: string | null }): Promise<string> {
      const clean = {
        type: draft.type,
        amount: draft.amount,
        date: draft.date,
        accountId: draft.accountId,
        toAccountId: draft.type === 'transfer' ? draft.toAccountId : null,
        category: draft.type === 'transfer' ? null : draft.category,
        note: draft.note.trim(),
      };
      if (draft.id) {
        const existing = await db.transactions.get(draft.id);
        if (!existing) throw new Error('El movimiento ya no existe.');
        await db.transactions.put({ ...existing, ...clean, updatedAt: nowIso() });
        return existing.id;
      }
      const id = newId();
      const now = nowIso();
      await db.transactions.add({
        ...clean,
        id,
        subscriptionId: draft.subscriptionId ?? null,
        createdAt: now,
        updatedAt: now,
      });
      return id;
    },

    async deleteTransaction(id: string): Promise<void> {
      await db.transactions.delete(id);
    },

    // ---------- Subscriptions ----------
    async saveSubscription(input: Omit<Subscription, 'id' | 'createdAt' | 'updatedAt' | 'billingDay'> & { id?: string }): Promise<string> {
      const now = nowIso();
      const withDay = { ...input, billingDay: Number(input.nextCharge.slice(8, 10)) };
      if (input.id) {
        const existing = await db.subscriptions.get(input.id);
        if (!existing) throw new Error('La suscripción ya no existe.');
        await db.subscriptions.put({ ...existing, ...withDay, id: existing.id, updatedAt: now });
        return existing.id;
      }
      const id = newId();
      await db.subscriptions.add({ ...withDay, id, createdAt: now, updatedAt: now });
      return id;
    },

    async deleteSubscription(id: string): Promise<void> {
      await db.subscriptions.delete(id);
    },

    /**
     * Records the charge due on `nextCharge` as an expense and moves the
     * subscription to its following charge, in one transaction.
     */
    async recordCharge(subscriptionId: string, chargedOn?: IsoDay): Promise<string> {
      return db.transaction('rw', db.subscriptions, db.transactions, async () => {
        const sub = await db.subscriptions.get(subscriptionId);
        if (!sub) throw new Error('La suscripción ya no existe.');
        const now = nowIso();
        const txId = newId();
        await db.transactions.add({
          id: txId,
          type: 'expense',
          amount: sub.amount,
          date: chargedOn ?? sub.nextCharge,
          accountId: sub.accountId,
          toAccountId: null,
          category: sub.category,
          note: sub.name,
          subscriptionId: sub.id,
          createdAt: now,
          updatedAt: now,
        });
        await db.subscriptions.update(sub.id, {
          nextCharge: nextChargeAfter(sub.nextCharge, sub.period, billingDayOf(sub)),
          updatedAt: now,
        });
        return txId;
      });
    },

    /** Moves the subscription to the following charge without recording a movement. */
    async skipCharge(subscriptionId: string): Promise<void> {
      const sub = await db.subscriptions.get(subscriptionId);
      if (!sub) return;
      await db.subscriptions.update(sub.id, {
        nextCharge: nextChargeAfter(sub.nextCharge, sub.period, billingDayOf(sub)),
        updatedAt: nowIso(),
      });
    },

    // ---------- Investments ----------
    async saveInvestment(input: Omit<Investment, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): Promise<string> {
      const now = nowIso();
      if (input.id) {
        const existing = await db.investments.get(input.id);
        if (!existing) throw new Error('La inversión ya no existe.');
        await db.investments.put({ ...existing, ...input, id: existing.id, updatedAt: now });
        return existing.id;
      }
      const id = newId();
      await db.investments.add({ ...input, id, createdAt: now, updatedAt: now });
      return id;
    },

    async deleteInvestment(id: string): Promise<void> {
      await db.investments.delete(id);
    },

    // ---------- Backup ----------
    async exportAll(): Promise<BackupData> {
      return db.transaction('r', db.accounts, db.transactions, db.subscriptions, db.investments, async () => ({
        accounts: await db.accounts.toArray(),
        transactions: await db.transactions.toArray(),
        subscriptions: await db.subscriptions.toArray(),
        investments: await db.investments.toArray(),
      }));
    },

    /** Adds records whose id is not on this device yet. Never overwrites existing data. */
    async importBackup(data: BackupData): Promise<{ added: number; skipped: number }> {
      return db.transaction('rw', db.accounts, db.transactions, db.subscriptions, db.investments, async () => {
        let added = 0;
        let skipped = 0;
        const merge = async <T extends { id: string }>(table: { get(id: string): Promise<T | undefined>; add(item: T): Promise<unknown> }, items: T[]) => {
          for (const item of items) {
            if (await table.get(item.id)) skipped += 1;
            else {
              await table.add(item);
              added += 1;
            }
          }
        };
        await merge(db.accounts, data.accounts);
        await merge(db.transactions, data.transactions);
        await merge(db.subscriptions, data.subscriptions);
        await merge(db.investments, data.investments);
        return { added, skipped };
      });
    },
  };
}

export type Repository = ReturnType<typeof createRepository>;
export const repo = createRepository(defaultDb);
