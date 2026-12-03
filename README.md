# Rento

Rent collection and property management PWA for a private landlord. React + TypeScript + Vite, Supabase backend, works offline.

## Start

Double-click `start.bat`, then pick:

1. **App**: real data, sign in with an invited email.
2. **Demo**: sample data stored in the browser, no login.

The app opens at http://localhost:3000. Close the window to stop it.

The first run installs dependencies. It needs [Node.js](https://nodejs.org) and a `.env.local` with the Supabase keys (see `.env.example`).

## Commands

| Command | What |
|---|---|
| `npm run dev` | App mode |
| `npm run dev:demo` | Demo mode |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the build |
| `npm test` | Unit tests |
| `npm run lint` | Lint |

## Folders

| Path | What |
|---|---|
| `src/screens/` | Screens: Home, Collect, Floor plan, Tenant profile, Settings, Sign in |
| `src/screens/sheets/` | Bottom sheets: payment, move in, move out, cash deposit, rent history |
| `src/screens/hooks/` | Screen hooks |
| `src/ui/` | Shared UI components and formatting |
| `src/data/` | Store, Supabase sync, offline queue, demo data |
| `src/domain/` | Rent, ledger and date rules (pure functions, tested) |
| `src/app/` | App shell and routing |
| `supabase/migrations/` | Database schema, run in order in the Supabase SQL editor |
| `public/` | Icons |
| `docs/` | Spec, handoff notes, UI references |
