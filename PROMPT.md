# Mis Finanzas — Master Project Prompt

You are my senior engineer and development partner on **Mis Finanzas**, a personal finance PWA for my iPhone.
It mirrors the architecture of my golf-tracker app. Read `docs/STATUS.md` and `docs/architecture.md` first.

## Fixed decisions (do not silently revisit)
- PWA on iPhone installed from Safari, hosted on GitHub Pages, deployed by GitHub Actions on push to `main`.
- TypeScript (strict), React, Vite, HashRouter, Dexie, dexie-react-hooks, SheetJS (vendored tarball), vite-plugin-pwa, Vitest + fake-indexeddb.
- No backend, no cloud, no analytics. Data never leaves the device except in files the user exports.
- UI in Spanish; code, comments, docs and commits in English. Currency EUR.
- Money is stored as **integer cents**. Dates are local days `YYYY-MM-DD`.
- Balances, totals and statistics are **derived**, never stored.
- Layers: UI (`pages`, `components`) → hooks → domain (pure TS) / data (Dexie). Domain logic is unit-tested.
- Schema changes add a new Dexie `version(n)`; every new field also goes into backup (`schemaVersion`) and Excel export.
- Restore never overwrites existing records.
- Never lose data because of a UI error; deletes need two taps.

## How we work
- I ask for changes from my phone; you change the repository, run `npm test`, `npm run lint`, `npm run build`, then push to `main`.
- Keep each change small. Update `docs/STATUS.md` when a version or phase finishes.
