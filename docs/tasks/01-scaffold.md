# Task 01: Project scaffold and UI shell

Read `CLAUDE.md` first and follow its working rules (English code and UI strings, no comments unless non-obvious, simplest thing that works).

## Hard rules
- Work in the repository root `C:\Work\Rental app`. The root already contains `CLAUDE.md`, `docs/`, `.gitignore`, `.git`. Do not delete or move them.
- Do NOT create or edit anything under `src/domain/`, `src/data/` or `supabase/`. Another engineer owns those folders.
- Do not run `git commit`, `git add` or any git write command.
- Do not add libraries beyond the list below without a strong reason.

## Stack
- Vite + React 19 + TypeScript (strict), set up in the repo root (not a subfolder). Scaffold into a temp folder and copy in if the template refuses a non-empty directory.
- Tailwind CSS v4 via `@tailwindcss/vite`.
- `react-router-dom` (v7, data router not required), `@tanstack/react-query`, `@supabase/supabase-js`, `idb`.
- `vite-plugin-pwa` (generateSW, autoUpdate). Manifest: name "Rent", short_name "Rent", theme_color `#F2F2F7`, background_color `#F2F2F7`, display standalone, simple generated PNG icons 192/512 (a near-black rounded square is fine).
- Fonts and icons bundled locally, no CDN: `@fontsource-variable/inter`, `material-symbols` (outlined).
- `vitest` with `npm test` script (`vitest run`). ESLint from the Vite template is fine.
- `.env.example` with `VITE_SUPABASE_URL=` and `VITE_SUPABASE_ANON_KEY=`.

## Design tokens
Port the Tailwind config embedded in `docs/ui/stitch/stitch_ios_landlord_rent_manager/home/code.html` (colors, radii, spacing, font sizes) into Tailwind v4 `@theme` in `src/index.css`. Keep the same token names so the Stitch HTML classes keep working when copied. Body background `light-background`, font Inter, `-webkit-tap-highlight-color: transparent`, safe-area insets respected.

## App shell
- `src/app/App.tsx`: router + `QueryClientProvider`.
- Layout: content column `max-w-[430px] mx-auto min-h-dvh`, bottom tab bar with 4 tabs: Home, Collect, Bills, Maintenance, using Material Symbols matching the Stitch screens (look at the nav in `home/code.html`). Active tab near-black, inactive gray.
- Routes (placeholder screens that just show a large title):
  - `/` redirect to `/home`
  - `/home`, `/collect`, `/collect/:propertyId`, `/tenants/:occupancyId`, `/tenants/:occupancyId/payments`, `/bills`, `/maintenance`
  - `/settings`, `/settings/properties/:propertyId`, `/settings/properties/:propertyId/layout`
  - `/sign-in` (no tab bar)
- Tab bar hidden on `/sign-in` and on the layout editor route.

## Reusable UI components in `src/ui/`
Build these generic, presentational components (props only, no data fetching), styled to match the Stitch HTML:
- `BottomSheet`: iOS-style sheet anchored to the bottom, grabber, height fits content (max 90dvh, scroll inside), dimmed backdrop, close on backdrop tap, Escape, and drag-down on the grabber/header. Optional title and close (x) button. Slide-up animation. Rendered in a portal. Respect bottom safe area.
- `LargeTitle` (root tab page header, with optional right action slot) and `NavBar` (back link with label, centered title + optional subtitle, optional right slot).
- `ListGroup` and `ListRow` (iOS grouped inset list; row with label, value, optional chevron, optional onClick).
- `Segmented` (segmented control).
- `Chip` (status pill: green, amber, red, blue, gray).
- `Button` (variants: primary near-black, secondary gray, plain text, destructive text; full width option).
- `Toggle` (iOS switch).
- `UndoBar` (dark bar with message, Undo action and a thin countdown line; props: message, durationMs, onUndo, onDone).
- `Icon` (wrapper for Material Symbols, props: name, filled, size).
- `MoneyText` helper: formats integer dollars as `$1,234` (amounts are whole dollars).

Add a dev-only route `/dev/ui` that shows every component in its main states so they can be reviewed.

## Done when
- `npm install`, `npm run build`, `npm run lint` and `npm test` all pass.
- `npm run dev` serves the shell; tabs navigate; `/dev/ui` shows all components; a BottomSheet can be opened and dismissed.
- Write a short summary of what you created to `docs/tasks/01-scaffold.result.md` (file list, any deviations, anything unfinished).
