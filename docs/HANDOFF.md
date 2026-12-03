# Handoff — Phase 1 MVP

## Run

| Command | What |
|---|---|
| `npm run dev` | Real mode, Supabase backend, http://localhost:3000 |
| `npm run dev:demo` | Demo mode, seeded local data (3 properties × 10 rooms), no login |
| `npm run build` / `npm run preview` | Production build / serve it on port 3000 |
| `npx vitest run` | Domain tests |

Demo data lives in the browser (IndexedDB). Settings → Reset demo reseeds it.

## Supabase state

Project `biliocwdijpyyzcgebvk`. Migrations `supabase/migrations/0001`–`0004` are applied in the SQL editor:

- Tables, RLS, the `generate_due_charges` cron job (hourly at :05).
- Grants.
- Invite whitelist (`allowed_email`). `luke7628@gmail.com` is seeded as admin.
- Move-out adjustment fix.

Only invited emails get a profile and can read or write. Others see "hasn't been invited yet".

## First use

1. `npm run dev`, enter `luke7628@gmail.com`, click the link in the email.
2. Settings → Properties → add each house. The anchor date is any past collection Sunday. Then edit the room layout.
3. Tap a vacant room → New tenant. For tenants already living there, set a past move-in date and enter **Owes today** (0 if fully paid).
4. Settings → Family → invite family emails.

## Optional dashboard changes (not done; need your OK)

- Authentication → Sign In / Providers → disable "Allow new users to sign up". This is extra hardening; the whitelist already blocks access.
- Authentication → URL Configuration → Site URL. It is `http://localhost:3000` by default. Change it to the deployed URL after deploying.
- Supabase's built-in email has a low hourly limit. Add custom SMTP if family sign-ins hit it.

## Not done

- **Deployment.** Run `npx vercel login` and then `npx vercel`. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel, then update the Site URL. Never expose `SUPABASE_SECRET_KEY` with a `VITE_` prefix.
- **Web Push reminders** and **Bills / Maintenance tabs** show "Coming soon".
- `.env.local` `SUPABASE_DB_URL` still has the `[YOUR-PASSWORD]` placeholder. The app doesn't need it; only CLI migrations would.
- No git repo or commits yet.
- Antigravity CLI quota is exhausted for about 7 days.
