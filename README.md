# Mis Finanzas (finance-tracker)

Personal finance tracker, built as an offline-first PWA for iPhone. Same approach as
[golf-tracker](https://github.com/Neilburt5/golf-tracker): all data stays on the phone.

- Live app: https://neilburt5.github.io/finance-tracker/
- Install: open the URL in Safari → Share → **Add to Home Screen**.
- Updates: every push to `main` is deployed by GitHub Actions. The app shows
  "Nueva versión disponible" → **Actualizar**.

## What it does (V0.1)

- **Movimientos**: expenses, income and transfers between your own accounts, by category, month by month.
- **Cuentas**: checking, savings, cash. Balance = opening balance + movements (derived, never stored).
- **Suscripciones**: monthly/yearly/etc. charges, real monthly cost, upcoming charges, one tap "Cobrado" records the expense.
- **Inversiones**: invested vs current value (updated by hand), gain and %.
- **Inicio**: net worth (available, savings, invested), this month's income/expenses/savings rate, where the money goes.
- **Copia y Excel**: JSON backup/restore (restore never overwrites) and Excel export (one row per record).

## Stack

TypeScript, React, Vite, Dexie (IndexedDB) + dexie-react-hooks, SheetJS (vendored), vite-plugin-pwa, Vitest.

## Development

```bash
npm install
npm run dev      # dev server
npm test         # unit tests
npm run build    # production build
npm run preview  # http://localhost:4173/finance-tracker/
```

## Documentation

- `PROMPT.md`: master project prompt (paste it when starting a new conversation)
- `docs/STATUS.md`: current version and next steps
- `docs/architecture.md`: layers, data model and decisions
