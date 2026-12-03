# Rental App Spec

## 1. Context

- 3 properties in NSW, all share houses. Every room is rented individually. About 10 rooms and 10 tenants per property.
- Self-managed. Verbal agreements, no lease documents.
- Rent is paid every fortnight, mostly in cash collected in person, some by bank transfer.
- Each property has one fixed collection day (Sunday). Properties may be on opposite fortnight cycles.
- Users: the owner (admin) and family members.
- Utilities (water, power, gas, internet) are paid entirely by the owner. No splitting.

## 2. Domain rules

### Billing
- Rent is paid in advance at the start of each period.
- Period = 14 days starting on the property's collection Sunday. `anchor_date` defines the cycle.
- On each collection date, generate one regular Charge per active occupancy equal to its current `rent_fortnight`.
- Daily rate = `rent_fortnight / 14`.
- All prorated amounts are rounded to the nearest $1.

### Move-in
- The move-in day is billed.
- `prorata = round(daily * days)` where days = (next collection date - move-in date).
- If the move-in date is a collection Sunday, the charge is the full fortnight.
- Regular fortnightly charges start from the next collection date.
- Bond default = 2 weeks of rent (= `rent_fortnight`). Weeks are editable per tenant (2, 3, 4). Store amount, optional "lodged" checkbox, nothing more.

### Move-out
- The move-out day is NOT billed. A Sunday move-out settles exactly.
- `billed_days = move_out - current_period_start`, capped at 14.
- `billed = round(daily * billed_days)`.
- Rent settlement: `net = paid_this_period - (arrears + billed)`. Positive = refund to tenant, negative = tenant owes.
- Bond is settled separately: bond held minus deductions (cleaning, damage), remainder refunded. Never mix rent settlement with bond.

### Ledger
- Charges and payments are append-only. A mistaken payment is voided, never deleted.
- Balance = sum(charges) - sum(non-voided payments). Positive = owes, negative = prepaid credit.
- Partial payments carry forward as balance.
- Overdue = outstanding balance from a previous period after the collection date. Grace days: configurable later.
- Every payment stores who recorded it and when.

### Cash
- Payment method: cash or transfer.
- Track "undeposited cash" per property. A CashDeposit records an amount banked and which cash payments it covers.

### Rent changes
- RentChange has an effective date and applies from the next period. Keep full history per occupancy.

## 3. Data model

| Table | Fields |
|---|---|
| user | name, role (admin / collector / viewer) |
| property | name, address, collect_weekday, anchor_date |
| room | property_id, label, floor, grid x, y, w, h, default_rent |
| tenant | name, phone, requirements, notes |
| occupancy | tenant_id, room_id, move_in, move_out, rent_fortnight, bond_weeks, bond_amount, bond_lodged, agreed_terms, notes |
| rent_change | occupancy_id, effective_date, new_rent |
| charge | occupancy_id, date, amount, type (regular / prorata / refund / adjustment), period_start, period_end |
| payment | occupancy_id, amount, method, paid_at, recorded_by, voided, deposit_id |
| cash_deposit | property_id, amount, date |
| loan | property_id, lender, balance, rate, rate_type, fixed_end, repay_day, repay_amount |
| bill | property_id, category, provider, amount, due_date, recurrence, paid, paid_date, attachment |
| expense | property_id, room_id (nullable), category, amount, hours, date, vendor, note, photo, tax_category |
| task | type, property_id, due_date, done |
| audit_log | who, when, what |

Row Level Security: family members see all properties; role decides write access. Tenant personal data must not be exposed to unauthenticated users.

## 4. Screens

Bottom tabs: Home, Collect, Bills, Maintenance. Four items maximum.

### Home
- Hero: net cash flow this month (labelled estimated), with rent minus expenses underneath.
- Tiles: Collected (of due), Arrears, Vacant rooms, Upcoming bills.
- "Needs attention": max 3 rows (overdue tenants, due inspections, renewals).
- "Coming up": move-ins and move-outs with small pills.

### Collect
- Property list cards with collection date, progress bar (collected of due), pills for overdue and vacant.
- Gear icon top right: add and edit property, edit room layout, family permissions.
- Property view: floor segmented control, 2D room grid editor result. Rooms are tiles with label, tenant first name and state.
  - Paid tile: name + checkmark only, no amount.
  - Unpaid, partial, overdue: amount due shown.
  - Common areas: dashed outline, no fill.
  - Legend hidden behind an info icon.
  - Footer: collected of due, undeposited cash, "Log cash deposit".
  - Quick mode toggle (optional, default off): a tap records cash in full and shows a 5 second undo bar.
- Tap tile opens a bottom sheet: amount due large, primary "Cash received", secondary "Transfer", "Other amount...", "View tenant profile". Vacant tile opens the move-in sheet.
- Move-in sheet: name, move-in date, rent, bond weeks (show bond amount), live prorata calculation.
- Tenant profile: summary (since, rent, balance as text "Owes $X" or "Credit $X"), notes and requirements, payments (last 3 + show all), rent history, bond, "Move out...".
- Move-out sheet: date, rent settlement section, bond section.

### Bills
- Loans (one per property): repayment, day of month, rate, fixed-rate end warning.
- Bill list grouped by week with filter chips: Water, Electricity, Gas, Internet, Council rates, Land tax, Insurance, Other.
- Check circle marks paid. Recurring bills auto-generate.
- Entry point to the financial year summary.

### Maintenance
- Quick entry: property, category chips (Repair, Plumber, Cleaning, Garden, Labour, Other), amount, optional hours and note behind a disclosure, optional photo. Target: under 15 seconds.
- Recent list, monthly totals per property.

### Financial year summary (tax export)
- Australian financial year Jul 1 to Jun 30. Label must match the period shown.
- Gross rent, deductible expenses by ATO rental categories (interest, council and water, insurance, repairs, utilities), net rental income. Export CSV / Excel.

## 5. Reminders (Web Push)

Overdue rent, bill due dates, annual smoke alarm check, routine inspection schedule, insurance renewal, loan fixed-rate expiry, upcoming move-in and move-out.

## 6. Phases

1. MVP: auth, property and room editor, tenants and occupancy, Collect tab with floor plan and quick payment, ledger, prorata and move-out calculations, Home summary, offline support.
2. Bills and loans, Maintenance, reminders, roles and audit log, cash deposit reconciliation.
3. Tax export, receipt generation (shareable), inspection reminders, data export and backup.

## 7. Open items

- UI language: English by default; decide whether to add Chinese.
- Grace period for overdue.
- Receipt format for cash payments (phase 3).
- Final UI revisions listed in `docs/ui/design-notes.md`.
