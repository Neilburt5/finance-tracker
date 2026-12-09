# Project Status

## Current version
V0.2 — Apple Pay import (December 2026).

## Done
- [x] Project, PWA, GitHub Pages deployment
- [x] Domain: money parsing/formatting, dates, categories, balances, net worth, monthly summary, subscriptions, validation, backup parsing (58 tests now)
- [x] Data: Dexie v1 (accounts, transactions, subscriptions, investments), repository
- [x] Screens: Inicio, Movimientos (list / by category), Nuevo movimiento, Suscripciones, Patrimonio (cuentas + inversiones), Copia y Excel
- [x] JSON backup/restore, Excel export, backup nudge, update prompt

## V0.2 — Apple Pay import
- [x] iPhone Shortcuts automation (Transaction/Wallet trigger) appends `date|amount|merchant|card` to `applepay.txt` in iCloud Drive
- [x] `/apple-pay`: open the file, review new payments, category suggested from merchant (user rules, then keywords), import
- [x] Dexie v2: `transactions.importKey` (dedupe), `merchantRules` table; backup schemaVersion 2 (reads v1)

## Ideas for next versions (not started)
- Import bank statements (CSV/Excel from the bank) with automatic categories
- Monthly budgets per category and alerts
- Evolution charts: net worth and savings month by month
- Savings goals
- Investment value history (one snapshot per update) and trading journal
- Editable categories
