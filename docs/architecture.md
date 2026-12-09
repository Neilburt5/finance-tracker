# Architecture

```text
UI (src/pages, src/components)
      ↓
Hooks (src/hooks: useFinanceData = live Dexie query, useMonthParam, useAccountNames)
      ↓
Domain (src/domain, pure TS)        Data (src/data: db.ts, repository.ts)
                                    Services (src/services: Excel, backup file, share sheet, storage persistence)
```

## Data model (Dexie v1)

```text
Account       id, name, kind (checking|savings|cash|other), openingBalance, archived
Transaction   id, type (expense|income|transfer), amount (>0 cents), date, accountId,
              toAccountId (transfers), category (null for transfers), note, subscriptionId
Subscription  id, name, amount, period (weekly|monthly|quarterly|yearly), nextCharge, billingDay,
              category, accountId, active
Investment    id, name, kind, invested, value, valuedOn, note
```

## Decisions
- **D1 Cents.** All money is integer cents to avoid float errors. Excel export converts to euros.
- **D2 Derived balances.** Account balance = openingBalance + movements. Editing an old movement can never leave a stale balance.
- **D3 Transfers** move money between own accounts and are neither income nor expense; they do not change net worth. Saving = transfer to a savings account.
- **D4 Fixed categories** in `domain/categories.ts`; ids are stored, labels can change.
- **D5 Subscriptions** do not create movements automatically. "Cobrado" records the expense and moves `nextCharge` forward keeping `billingDay` (31 Jan → 28 Feb → 31 Mar). "Saltar" moves forward without a movement.
- **D6 Investments** are valued by hand (no network, no price feeds). A new contribution adds to both invested and value.
- **D7 Accounts with movements are archived, not deleted.** The last active account cannot be deleted.
- **D8 Load everything in memory.** A personal ledger is a few thousand rows; `useFinanceData` reads all tables live and the domain computes.
- **D9 Backup** is JSON with `app` and `schemaVersion`; restore validates every record and only adds missing ids.
