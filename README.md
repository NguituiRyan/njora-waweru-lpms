# Njora Waweru & Associates — Legal Practice Management System

A complete, end-to-end law firm system for a Nairobi practice: a public marketing
website, a full practice management application for the firm's staff, and a secure
client portal — all on one Next.js codebase and one Postgres database.

Modelled on the real firm at [njorawaweruadvocates.com](https://njorawaweruadvocates.com/)
and on how commercial practice management systems (Clio, MyCase, PracticePanther) are
structured, adapted to Kenyan practice: KES, VAT at 16%, M-Pesa, Kenyan court naming and
case numbering, and a client account run the way the Advocates Act requires.

---

## Demo accounts

Every account uses the password **`demo1234`**. The sign-in page lists them all with
one-click login, so nothing needs typing.

| Role | Email | Sees |
|---|---|---|
| Managing Partner | `njora@njorawaweruadvocates.com` | Everything, including settings |
| Partner | `grace.mwangi@njorawaweruadvocates.com` | Everything except firm settings |
| Advocate | `david.ochieng@njorawaweruadvocates.com` | Matters, diary, time, billing, reports |
| Associate | `amina.hassan@njorawaweruadvocates.com` | Matters, diary, tasks, time, documents |
| Paralegal / Clerk | `peter.kamau@njorawaweruadvocates.com` | Read-heavy: matters, diary, filing, time |
| Accountant | `esther.kariuki@njorawaweruadvocates.com` | Billing, client account, reports — no case files |
| Client (individual) | `wanjiku.kamau@gmail.com` | Her own matters only, in the portal |
| Client (corporate) | `michael.kariuki@sarovaheights.co.ke` | Sarova Heights' matters only |

Roles are enforced **server-side** on every request. An advocate hitting `/app/trust`
is redirected, not merely hidden from the menu; a client hitting `/app` is sent to
`/portal`, and a client requesting another client's matter gets a 404.

---

## What's in it

**Public website** — home, about, seven practice-area pages, team (live from the
database), and a contact page whose enquiry form writes a real lead into the CRM.

**Practice management** (`/app`)

- **Dashboard** — active matters, unbilled WIP, receivables, client-account balance, the
  21-day court diary, your tasks, new enquiries and a firm activity feed
- **Matters** — file references auto-generated per practice area and year
  (`NWA/LIT/2026/003`), court and case-number tracking, responsible advocate and
  supervising partner, billing basis, stage and status workflow
- **Clients** — individuals and corporates, KRA PIN, client numbers, portal access
- **Court diary** — attendances grouped by day, with adjournment/outcome recording and
  next-date capture
- **Tasks** — assignment, priorities, due dates, overdue tracking
- **Time & disbursements** — narrative time entries with per-earner rates, utilisation,
  Kenyan disbursement categories (filing fees, official searches, stamp duty, process
  server)
- **Billing** — one click draws all unbilled time and disbursements onto a fee note, VAT
  applied to fees only, receipts against invoices (M-Pesa code, RTGS, cheque)
- **Client account** — the trust ledger, per-client balances, and a hard block on any
  withdrawal that would overdraw a client
- **Documents** — register indexed by matter, with confidentiality and client-visibility
  flags
- **Enquiries** — website leads through a pipeline to conversion into a client record
- **Messages, Team, Reports, Settings** — secure client correspondence, role permission
  matrix, realisation/utilisation analytics, firm profile and audit trail

**Client portal** (`/portal`) — the client's own matters, court dates, fee notes,
client-account statement, shared documents, and a private message thread with their
advocate.

---

## Stack

Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · Supabase (Postgres) ·
Recharts · bcrypt + JWT session cookies · deployed on Vercel.

## Running locally

```bash
npm install
cp .env.example .env.local   # fill in your Supabase URL + key
npm run dev
```

Seed the demo dataset (12 clients, 18 matters, court diary, time, fee notes, receipts,
client-account ledger, documents, enquiries and messages):

```bash
node scripts/seed.mjs
```

The script is safe to re-run — it clears only the `lf_*` tables it owns.

## Database

All tables are prefixed `lf_` so the system can share a Supabase project with other
applications instead of needing a paid project of its own. The schema lives in the
Supabase migrations `lf_core_schema` and `lf_rls_policies`.

RLS is enabled on every table. Because all authorization is enforced in the Next.js
server layer (httpOnly JWT session + per-route role checks) and the browser never talks
to PostgREST directly, the policies grant access to the API role. Set
`SUPABASE_SERVICE_ROLE_KEY` in the environment and the server uses that instead, at
which point those grants can be tightened.
