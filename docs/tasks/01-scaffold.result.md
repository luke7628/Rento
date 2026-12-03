# Task 01: Project scaffold and UI shell — Result

## Summary
Scaffolded the Vite + React 19 + TypeScript (strict) + Tailwind CSS v4 + PWA project in the repository root, ported all Stitch design tokens into Tailwind v4 `@theme` in `src/index.css`, built the mobile-column app shell with 4-tab navigation and placeholder routes, and implemented all reusable presentational UI components in `src/ui/` plus the dev-only `/dev/ui` showcase route.

Nothing under `src/domain/`, `src/data/`, or `supabase/` was created or modified.

## Files created
- `.env.example`
- `.oxlintrc.json`
- `index.html`
- `package.json`
- `package-lock.json`
- `tsconfig.json`
- `tsconfig.app.json`
- `tsconfig.node.json`
- `vite.config.ts`
- `public/favicon.svg`, `public/icons.svg` (from Vite template)
- `public/pwa-192x192.png`, `public/pwa-512x512.png` (generated `#1C1C1E` rounded-square PWA icons on `#F2F2F7`)
- `src/index.css`
- `src/main.tsx`
- `src/app/App.tsx`
- `src/app/AppShell.tsx`
- `src/app/PlaceholderScreen.tsx`
- `src/app/DevUiPage.tsx`
- `src/ui/BottomSheet.tsx`
- `src/ui/Button.tsx`
- `src/ui/Chip.tsx`
- `src/ui/Icon.tsx`
- `src/ui/LargeTitle.tsx`
- `src/ui/ListGroup.tsx`
- `src/ui/MoneyText.tsx`
- `src/ui/money.ts`
- `src/ui/money.test.ts`
- `src/ui/NavBar.tsx`
- `src/ui/Segmented.tsx`
- `src/ui/Toggle.tsx`
- `src/ui/UndoBar.tsx`
- `src/ui/index.ts`

## Deviations
- **Linter**: The current `create-vite` `react-ts` template uses `oxlint` (`"lint": "oxlint"`) rather than ESLint; kept the template linter as-is.
- **Tailwind v4 transition duration tokens**: Added `@utility duration-state-change`, `@utility duration-surface-enter`, and `@utility duration-surface-exit` alongside `@theme` in `src/index.css` so Stitch duration utility classes resolve in Tailwind v4.
- **`formatMoney` helper location**: Placed `formatMoney` in `src/ui/money.ts` and re-exported it from `src/ui/index.ts` so `MoneyText.tsx` exports only a React component (satisfying `react/only-export-components`).
- **Additional dev-only dependency**: Installed `tailwindcss` as a devDependency alongside `@tailwindcss/vite` (required peer dependency for Tailwind CSS v4).

## Verification
- `npm install`: passed.
- `npm run build` (`tsc -b && vite build`): passed (generated `dist/manifest.webmanifest`, `dist/sw.js`).
- `npm run lint` (`oxlint`): passed with 0 warnings and 0 errors.
- `npm test` (`vitest run`): 2 test files, 18 tests passed (`src/domain/domain.test.ts` and `src/ui/money.test.ts`).
- `npm run dev` + headless Chrome CDP verification: verified `/` redirects to `/home`, 4 bottom tabs navigate between `/home`, `/collect`, `/bills`, `/maintenance`, tab bar hides on `/sign-in` and `/settings/properties/prop-1/layout`, `/dev/ui` renders all components, and `BottomSheet` opens and dismisses via `Escape` and close button.

## Unfinished
- None.
