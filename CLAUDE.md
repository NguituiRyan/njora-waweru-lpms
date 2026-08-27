# Njora Waweru & Associates — LPMS

Legal practice management ERP for a Nairobi law firm: staff practice-management app
(`/app`) + client portal (`/portal`), on one Next.js codebase.

There is **no public marketing site**. `/` redirects to `/app`, `/portal` or `/login`
depending on the session, and the root layout sets `robots: noindex`. Do not reintroduce
public pages; enquiries are captured inside the app instead of by a web form.

## Commands

```bash
npm run dev            # dev server on :3000
npm run build          # production build — must pass before deploying
npx tsc --noEmit       # typecheck
node scripts/seed.mjs  # wipe + reseed the demo dataset (safe to re-run)
```

## Stack

Next.js 16 App Router · TypeScript · Tailwind v4 · Supabase (Postgres) · Recharts ·
bcryptjs + jose (JWT cookie sessions) · Vercel.

## Database

Shared Supabase project — **every table is prefixed `lf_`** so this system coexists with
other apps in the same project. Never create unprefixed tables here.

`src/lib/supabase.ts` exports a deliberately loosely-typed client (`SupabaseClient<any>`);
pages narrow rows themselves. Two gotchas that have bitten before:

- **Never build a `.select()` string with `+` concatenation.** It widens to `string`, and
  supabase-js's literal-type parser then returns `GenericStringError` for every column.
  Keep each select as one string literal.
- **Disambiguate embeds when two FKs link the same pair of tables.** `lf_matters` →
  `lf_users` needs `lf_users!lf_matters_responsible_advocate_fkey(...)`; `lf_clients` →
  `lf_users` needs `!lf_clients_relationship_partner_fkey`; `lf_tasks` needs
  `!lf_tasks_assignee_id_fkey`. Without the hint the query silently returns null and the
  page 404s.

## Auth & roles

Custom auth, not Supabase Auth: `lf_users.password_hash` (bcrypt) + a signed JWT in an
httpOnly cookie. `src/lib/auth.ts` exposes `requireStaff()`, `requireClient()` and
`requirePermission(perm)`; the permission matrix lives in `src/lib/types.ts`.

Guard every staff page with `requirePermission(...)`, and scope every portal query by
`user.client_id` so one client can never read another's file.

Demo accounts are `is_demo = true` and all share the password `demo1234`; the login page
renders one-click buttons for them.

## Layout conventions

Tailwind's automatic minimum sizing on grid/flex items fights `truncate` and horizontally
scrollable tables, producing sideways scroll on mobile. Two rules keep it fixed:

- Grids with responsive columns must carry a base `grid-cols-1`
  (`grid grid-cols-1 ... xl:grid-cols-3`), so tracks are `minmax(0, 1fr)`.
- Non-card grid-item wrappers need `min-w-0`. `.card` already sets `min-width: 0`.

Wrap every wide table in `<div className="scroll-x">`. Verify at 375px before shipping.

## Conventions

- Money is KES throughout (`kes()` in `src/lib/format.ts`); VAT is 16% and applies to
  professional fees, never to disbursements.
- Reference numbers are generated server-side: matters `NWA/<AREA>/<YEAR>/<NNN>`,
  clients `NWA/C/NNNN`, fee notes `INV-<YEAR>-NNNN`, receipts `RCT-<YEAR>-NNNN`.
- Use the firm's own vocabulary in the UI: matters (not cases), fee notes (not invoices),
  disbursements (not expenses), client account (not trust account), advocates (not
  lawyers).
- Mutations live in `src/lib/actions.ts` as server actions, and each one writes an
  `lf_activity` row via `logActivity()`.
