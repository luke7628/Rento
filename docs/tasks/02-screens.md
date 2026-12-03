# Task 02: Build all Phase 1 screens

Read `CLAUDE.md`, `docs/spec.md` (sections 2 and 4) and `docs/ui/design-notes.md` first.

## Hard rules
- Visual reference: the Stitch HTML in `docs/ui/stitch/stitch_ios_landlord_rent_manager/<screen>/code.html`. Match layout, spacing, typography and colors closely, translated to React + the Tailwind tokens already in `src/index.css`, using the components in `src/ui/`. Ignore the sample data and Stitch's `<title>`.
- Data and logic live in `src/domain/` and `src/data/` (import from `../data` / `../domain`). **Do not edit any file in `src/domain/`, `src/data/` or `supabase/`.** If you need a helper that is missing, put it next to the screen and list it in your result file.
- All money values are whole dollars. Format with the existing money helper (`$1,234`). Balance is always text: `balanceText()`.
- Dates are ISO `YYYY-MM-DD` strings. "Today" is `todayIn()` from `src/domain`. Add `src/ui/format.ts` with `formatDate(iso)` → `Sun 6 Dec` and `formatDateLong(iso)` → `7 Sep 2025` (en-AU, computed in UTC from the ISO string).
- Never use `window.alert/confirm/prompt`. Confirmations are bottom sheets.
- No git write commands. No new dependencies.
- Color only for status: green paid, amber partial, red overdue, blue incoming, gray vacant. Primary buttons near-black.

## Data API (already implemented)
- `useData()` → snapshot `{ property, room, tenant, occupancy, rent_change, charge, payment, cash_deposit, profile }` (arrays of rows, see `src/data/types.ts`). Re-renders on change.
- `useSyncState()` → `{ ready, online, syncing, pending, lastSyncAt, failed }`; `demoMode` boolean.
- `startStore()`: call once after the user is signed in. `useAuth()`, `sendSignInLink(email)`, `signOut()`.
- Selectors: `propertySummary(d, property, today)`, `roomsOf(d, propertyId)`, `roomTile(d, room, today)` (state: `common | vacant | incoming | paid | due | partial | overdue`, `amountDue`, `tenant`, `occupancy`, `ledger`), `ledgerOf`, `occupancyBalance`, `paymentsOf`, `chargesOf`, `currentRent(d, occupancy, today)`, `propertyOfRoom`, `comingUp(d, today)`.
- Actions (all return promises, all work offline): `recordPayment`, `voidPayment`, `moveIn(d, …)`, `previewMoveOut(d, occupancyId, date)`, `moveOut(d, …)`, `changeRent`, `updateTenant`, `updateOccupancy`, `saveProperty`, `saveRooms(d, propertyId, rooms)` (throws if deleting a room with history), `newRoomId()`, `logCashDeposit`.
- Domain: `moveInCharge(anchor, moveIn, rent)`, `defaultBond(rent, weeks)`, `bondSettlement(held, deductions)`, `nextCollection`, `periodStart`, `isCollectionDate`, `weekday`.

## Bootstrap
- `main.tsx`/`App.tsx`: `useAuth()`. Loading → blank screen. Signed out → only `/sign-in`. Signed in → call `startStore()` once, render app.
- A slim banner under the status bar when offline or `pending > 0`: "Offline · 3 changes waiting" / "Syncing…". In `demoMode` show a small gray "Demo data" pill in Settings only.

## Screens (Stitch folder in brackets)
1. **Sign in** `/sign-in` [sign_in]: email → `sendSignInLink`; then "Check your email for a sign-in link". Show errors inline.
2. **Home** `/home` [home]:
   - Hero "Net cash flow this month (estimated)": sum of non-voided payments with `paid_at` in the current calendar month. Subline "Rent $X − Expenses $0".
   - Tiles: "Collected" `$X` "of $Y due" (sum of `propertySummary` collected/due), "Arrears" (red if > 0), "Vacant rooms", "Undeposited cash" (replaces Upcoming bills in Phase 1).
   - "Needs attention" max 3 rows: one row per overdue tenant sorted by arrears ("Ben Carter · Maple St R2 · $240"), tap → tenant profile; if more than 3, last row "N more overdue" → /collect. Hide section when empty.
   - "Coming up": `comingUp()` rows with Move-in (blue) / Move-out (amber) pills, tap → tenant profile.
3. **Collect** `/collect` [collect]: large title, gear → `/settings`. Card per property: name, "Next collection Sun 6 Dec" (`nextCollectionDate`, or "Collection today" if today is a collection date), "$3,580 of $5,160" with near-black progress bar, pills "2 overdue" (red) and "1 vacant" (gray), tap → floor plan.
4. **Floor plan** `/collect/:propertyId` [maple_st_floor_plan, maple_st_upstairs, maple_st_quick_mode]:
   - NavBar: back "Collect", title property name, subtitle collection date, info icon → sheet with the status legend.
   - Segmented control of floors present in rooms (0 "Ground", 1 "Upstairs", n "Level n").
   - CSS grid: columns = max(x+w) (at least 3), rows = max(y+h); each room placed with `gridColumn: x+1 / span w`, `gridRow: y+1 / span h`. The grid fills the remaining screen height (rows `1fr`), tiles never smaller than 88px.
   - Tile per `roomTile` state exactly like Stitch: label top-left, status icon top-right (check paid, half circle partial, exclamation overdue, arrow incoming, "Due" text for due), first name bottom-left; amount due under the name for due/partial/overdue only; paid shows no amount; vacant gray "Vacant" + "$540 / fortnight" (default rent); incoming blue with move-in date; common areas dashed outline, no fill, centered label.
   - Footer: "$3,580 of $5,160" + "$900 undeposited", Quick mode toggle (persist in localStorage), "Log deposit" → Cash deposit sheet.
   - Tap behaviour: vacant → Move-in sheet; incoming → tenant profile; common → nothing; others → Payment sheet. In Quick mode, tapping a due/partial/overdue tile records cash for `amountDue` using `src/screens/useQuickPay.ts` (write it): show `UndoBar` "Cash $460 recorded · Tom" for 5 s; the payment is only committed via `recordPayment` when the bar finishes, or immediately if the page becomes hidden (`visibilitychange`) or another quick pay starts; Undo cancels it. The tile shows paid optimistically meanwhile.
5. **Payment sheet** [payment_sheet_sara_lee]: name, "Room 4 · $440 per fortnight", status chip; big amount due + "Due" / "Overdue" caption; primary "Cash received $220" and secondary "Transfer" (both record full `amountDue`, `paid_at` today); rows "Other amount…" (opens Other amount sheet in place, with Back) and "View tenant profile". When nothing is due show "Paid" with the balance text and keep only the two rows.
6. **Other amount sheet** [other_amount_sara_lee]: large numeric input (`inputMode="numeric"`), chips "$220 Full" / "$110 Half", "Remaining after payment: $20" (amber) or "Credit after payment: $X", Method segmented Transfer/Cash defaulting to **Cash**, Received date (default today), Note optional, button "Record $200" disabled when amount ≤ 0.
7. **Move-in sheet** [new_tenant_room_8], title "New tenant · R8": Name (required), Phone (optional), Move-in date (default today), Rent per fortnight (default room `default_rent`), Bond weeks segmented 2/3/4 with amount shown "$540 (2 weeks)" (`defaultBond`, editable amount), First payment card from `moveInCharge`: "$424" and "11 days × $38.57, until Sun 20 Dec" (`until` = periodEnd + 1 day) or "Full fortnight" when 14 days. "Confirm move-in" → `moveIn(d, …)`.
8. **Tenant profile** `/tenants/:occupancyId` [sara_lee_tenant_profile]: NavBar back to the property floor plan, title tenant name, right "Room 4". Summary card Since / Rent "$440 / fortnight" (`currentRent`) / Balance text (red dot + red when owes, green when credit). Notes and Requirements cards (tap → sheet with textarea → `updateTenant`). Payments: last 3 (date, "Cash"/"Bank transfer", "· Partial" not needed), "Show all" → all payments. Rows "Rent history" (sheet) and "Bond" (`$440 · 2 weeks`, tap → sheet with amount, weeks and "Lodged" toggle → `updateOccupancy`). "Move out…" red text button → Move-out sheet. If the occupancy has `move_out` in the past, show "Moved out Sun 13 Dec" instead of the Move out button.
9. **All payments** `/tenants/:occupancyId/payments` [all_payments_sara_lee]: full list newest first. Voided rows: strikethrough amount and date, red "Voided". Swipe a row left (pointer events, works with mouse and touch) to reveal a red "Void" button; tapping it opens a confirm sheet "Void $220 payment from Sat 29 Nov?" with destructive "Void payment" → `voidPayment`.
10. **Rent history sheet** [rent_history_sara_lee]: rows newest first: each rent change "$460 / fortnight" "Effective from 20 Dec 2026", plus the original rent "since <move_in>"; current one gets a green "Current" chip (match `currentRent`). Section "Change rent" with note "Applies from next period": New rent, Effective from (date, default next collection date), button "Change rent" → `changeRent`.
11. **Move-out sheet** [move_out_sara_lee], title "Move out · R4": Move-out date (default today). Section **Rent settlement** from `previewMoveOut`: "Rent for 7 days stayed" $billed, "Balance before move-out" (balanceText of current balance), "Result": `settlement > 0` "Tenant owes $X" red, `< 0` "Refund to tenant $X", `0` "Settled". When refund: toggle "Refund paid now" (default on). Section **Bond** (never mixed with rent): Bond held, Cleaning (input), Damage (input), "Bond to refund" (`bondSettlement`), or red "Tenant owes $X beyond bond" when shortfall. "Confirm move-out" → `moveOut(d, { occupancyId, moveOut, refundPaid, bondNote })` where bondNote = `Bond on move-out: held $440, cleaning $0, damage $0, refunded $440`.
12. **Cash deposit sheet** [log_cash_deposit]: "Undeposited cash · Maple St", big total of selected, list of `undepositedPayments` with check circles (all selected by default, tap to toggle), "Mark $900 deposited" → `logCashDeposit({ propertyId, date: today, paymentIds, amount })`. Empty state "No undeposited cash".
13. **Settings** `/settings` [settings]: Properties list → detail, "+ Add property" → `/settings/properties/new`. Family: profiles with role; "Invite member" row opens a sheet explaining "Invite family members from the Supabase dashboard (Authentication → Users → Invite)". Sync row: "All changes synced" / "N changes waiting" / "Demo data". Red "Sign out" → `signOut()`.
14. **Property detail** `/settings/properties/:propertyId` (and `new`) [property_detail_maple_st]: Name, Address, Collection day (fixed "Sunday"), Cycle anchor date (date input; must be a Sunday, show inline error otherwise). "Save" in NavBar → `saveProperty` (collect_weekday 0). Row "Edit room layout" (only for existing properties).
15. **Room layout editor** `/settings/properties/:propertyId/layout` [room_layout_editor]: NavBar Cancel / "Edit layout" / Done. Floor segmented control + "Add floor". Dotted grid, 3 columns, rows = max(y+h)+1. Draft is local state (copy of rooms); blocks can be dragged to move (snap to cells) and resized from a bottom-right handle (snap), overlaps rejected, selected block shows handles. Bottom toolbar "Add room" / "Add common area" (first free cell, label `R<n>` / "Common"). Selected block opens a sheet: Label, Type segmented Room / Common area, Default rent per fortnight (rooms only), red Delete. Done → `saveRooms(d, propertyId, draft)`; on error show the message in a sheet and stay.
16. **Bills** and **Maintenance**: large title + quiet empty state "Coming soon".

## Done when
- `npm run build`, `npm run lint`, `npm test` pass.
- `npm run dev:demo` (ignores `.env.local`, do not edit or read `.env.local`) starts in demo mode with seeded data and every screen above works end to end in a 390×844 viewport: record cash, transfer, other amount, quick mode with undo, void, move-in on a vacant room, move-out, rent change, deposit, property edit, layout edit.
- Write `docs/tasks/02-screens.result.md`: what was built, deviations, known issues, helpers you added.

