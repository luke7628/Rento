# Rental App

Rent collection and property management PWA for a private landlord (3 share houses in NSW, ~10 rooms each, ~40 tenants). Used by the owner and family on phone and desktop with shared data.

Read `docs/spec.md` before planning or coding. UI references are in `docs/ui/`.

## Working rules

- Talk to the user in Chinese. Keep replies short: logic and facts only. English technical terms are fine (the user's software is English).
- All code, identifiers and UI strings in English. No code comments unless the logic is non-obvious.
- No legal advice. Implement features only; do not add legal disclaimers or compliance flows unless asked.
- Plan first. For any new phase, outline the plan and wait for the user's confirmation before writing code.
- Prefer the simplest thing that works. No speculative abstractions.

## Product principles

- Collecting rent must be fast: one or two taps per tenant. Most rent is paid in cash, in person.
- Apple-like restraint: one thing matters per screen, secondary actions hidden behind sheets, swipe, long-press or disclosure.
- Color is reserved for status (green paid, amber partial, red overdue, blue incoming, gray vacant). Primary actions use near-black.

## Stack (decided)

- React + TypeScript + Vite, PWA (installable, offline capable).
- Supabase: Postgres, Auth, Storage, Row Level Security.
- Offline: IndexedDB queue, sync on reconnect. Payments and charges are append-only, so merges do not conflict.
- Web Push for reminders.

## Non-goals

3D floor plan, bank CSV matching, water bill splitting, contract/lease template management, tenant self-service portal.
