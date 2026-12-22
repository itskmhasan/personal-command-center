# Personal Command Center

A private, bilingual (English & বাংলা), dark-mode personal productivity and information management platform built with Next.js App Router, TypeScript (strict mode), Tailwind CSS, Supabase, PostgreSQL, and `next-intl`.

> **Current Status: Phase 2 — Productivity Complete**
> Tasks, Markdown notes, and calendar events are connected to Supabase. Phases 3–5 remain scheduled.

---

## Architecture & Tech Stack

- **Framework:** Next.js 16 (App Router, `src/proxy.ts` route protection)
- **Language:** TypeScript (strict mode)
- **Styling & UI:** Tailwind CSS v4 with custom dark charcoal/slate tokens (`#101318`, `#191F29`, `#8B7CF6`), Radix UI primitives, Lucide icons, Sonner toasts
- **Internationalization:** `next-intl` with English (`en`) and Bengali (`bn`) message catalogs and cookie persistence
- **Backend & Database:** Supabase Auth, PostgreSQL (`NUMERIC(14,2)` money storage, composite ownership foreign keys), private Supabase Storage (`documents` bucket), strict Row Level Security (RLS)
- **Validation & Forms:** Zod v4 + React Hook Form
- **Charts:** Recharts
- **Testing:** Vitest + Testing Library

---

## Folder Structure

```text
├── messages/
│   ├── en.json               # English translations
│   └── bn.json               # Bengali (বাংলা) translations
├── scripts/
│   └── bootstrap-owner.mjs   # One-time CLI script to create the owner user
├── supabase/
│   └── migrations/
│       ├── 0001_initial_schema.sql
│       ├── 0002_rls_and_storage.sql
│       ├── 0003_single_user_guard.sql
│       ├── 0004_table_role_grants.sql
│       └── 0005_phase2_task_event_helpers.sql
├── src/
│   ├── proxy.ts              # next-intl routing + Supabase session protection
│   ├── app/
│   │   └── [locale]/
│   │       ├── (auth)/login/ # Bilingual login page
│   │       └── (dashboard)/  # Protected workspace shell & module routes
│   ├── components/
│   │   ├── layout/           # Collapsible sidebar, mobile drawer, header, ⌘K search
│   │   ├── shared/           # Brand mark, language switcher, empty states
│   │   └── ui/               # Reusable accessible Radix/Tailwind primitives
│   ├── features/
│   │   ├── auth/             # Login form & server actions
│   │   ├── dashboard/        # Real Supabase summary queries & Recharts chart
│   │   ├── settings/         # User settings & profile persistence
│   │   └── finance|documents|tasks|notes|calendar|family|productivity/
│   ├── i18n/                 # Routing, navigation, and request config
│   ├── lib/
│   │   ├── supabase/         # Browser, server, proxy session, and auth guards
│   │   ├── utils/            # Exact minor-unit money math & timezone date helpers
│   │   └── validations/      # Zod schemas
│   └── types/                # Strict TypeScript database definitions
└── tests/unit/               # Vitest unit tests
```

---

## Required Environment Variables

Copy `.env.example` to `.env.local` and fill in your Supabase project values:

```bash
cp .env.example .env.local
```

| Variable | Exposure | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Browser + Server | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Browser + Server | Your Supabase anon/public key |
| `NEXT_PUBLIC_APP_URL` | Browser + Server | Base URL (e.g. `http://localhost:3000` or Vercel URL) |
| `PCC_OWNER_EMAIL` | Server-only | Optional owner email lock enforcing single-user access server-side |
| `SUPABASE_SERVICE_ROLE_KEY` | CLI only | Used **only** when running `scripts/bootstrap-owner.mjs` (never commit!) |

Never commit `.env.local` or expose `SUPABASE_SERVICE_ROLE_KEY`.

---

## Database Setup & Migrations

Apply the SQL migrations in order using the **Supabase SQL Editor** or **Supabase CLI**:

1. `supabase/migrations/0001_initial_schema.sql` — Creates all 10 tables (`profiles`, `user_settings`, `accounts`, `categories`, `transactions`, `documents`, `tasks`, `notes`, `events`, `family_members`), indexes, `updated_at` triggers, auto-profile trigger, and composite ownership foreign keys.
2. `supabase/migrations/0002_rls_and_storage.sql` — Enables RLS on all 10 tables (`auth.uid() = user_id`), blocks client role escalation, creates the private `documents` bucket (20 MB limit, PDF/JPG/JPEG/PNG/DOCX/XLSX), and attaches storage ownership policies.
3. `supabase/migrations/0003_single_user_guard.sql` — Adds database-level defense-in-depth blocking additional signups once an owner exists while `app_config.allow_public_signup` is `false`.
4. `supabase/migrations/0004_table_role_grants.sql` — Grants Supabase API roles the table privileges required by RLS.
5. `supabase/migrations/0005_phase2_task_event_helpers.sql` — Synchronizes task completion timestamps.

With the Supabase CLI:

```bash
supabase link --project-ref <your-project-ref>
supabase db push
```

---

## Bootstrapping the Single Owner Account

No credentials or default passwords are stored in this repository. To provision the first authorized owner account securely:

1. In Supabase Dashboard → **Authentication → Sign In / Providers → Email**, disable **"Allow new users to sign up"** after bootstrapping (or create the user via the script below).
2. Run the bootstrap script (it prompts interactively for a password ≥ 12 characters):

```bash
NEXT_PUBLIC_SUPABASE_URL="https://your-project-ref.supabase.co" \
SUPABASE_SERVICE_ROLE_KEY="your-service-role-key" \
OWNER_EMAIL="you@example.com" \
OWNER_FULL_NAME="Your Name" \
node scripts/bootstrap-owner.mjs
```

3. Set `PCC_OWNER_EMAIL=you@example.com` in `.env.local` and your Vercel project environment variables.
4. Clear `SUPABASE_SERVICE_ROLE_KEY` from your local shell/environment.

---

## Local Development Commands

```bash
npm install          # Install dependencies
npm run dev          # Start Next.js dev server at http://localhost:3000
npm run lint         # Run ESLint
npm run typecheck    # Run TypeScript strict type checking
npm test             # Run Vitest unit tests
npm run build        # Build production bundle
npm run start        # Start production server
```

---

## Deployment (Vercel)

1. Push this repository to GitHub (confirm `.env.local` is ignored by Git).
2. Import the repository into **Vercel**.
3. Configure environment variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_APP_URL`, and `PCC_OWNER_EMAIL` (do **not** set `SUPABASE_SERVICE_ROLE_KEY` in Vercel).
4. Add your production URL to Supabase Dashboard → **Authentication → URL Configuration** (`Site URL` and `Redirect URLs`).
5. Deploy!

---

## Roadmap

- **Phase 1 (Complete):** Foundation, dark design system, Supabase schema & RLS migrations, single-user auth, EN/BN localization, responsive dashboard shell, live dashboard queries, settings persistence.
- **Phase 2 (Complete):** Tasks, bilingual Markdown notes, monthly calendar, event CRUD, filtering, and pinned notes.
- **Phase 3:** Personal Finance (accounts, categories, transactions, transfers, reports, CSV export).
- **Phase 4:** Document Manager (private uploads, previews, signed URLs) & Family Hub.
- **Phase 5:** Browser-side Productivity Toolkit (text, CSV, date, number, Excel helpers).
- **Phase 6:** E2E Playwright tests, security review, performance optimization, production deployment.
