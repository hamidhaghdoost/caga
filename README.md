# Cagatori

> A small, self-hostable coffee-round tracker with stats that make the office arguments more interesting.

Cagatori is a React single-page app for recording coffee runs: where they happened, who joined, and who paid. It stores everything in Supabase and computes dashboards, charts, and "fun facts" directly in the browser. There is no backend server to run — deploy the static bundle anywhere and point it at your own Supabase project.

## Features

- **Coffee sessions** — date, time, bar, attendees, and payers with a per-person coffee count. Validation keeps the books balanced: the number of coffees paid for must equal the number of attendees.
- **Personal dashboard** — total paid, sessions joined, net balance, current/best free-ride streak, pay ratio, and a clickable "lucky weekday" breakdown.
- **Payments & stats** — a filterable history plus charts for spending, frequency, bars, and trends.
- **Fun facts & memories** — lightweight summaries and highlights derived from the same data.
- **User & bar admin** — create users, set roles, archive/restore accounts, impersonate a user for support, and reset a password.
- **Auth & permissions** — Supabase Auth with row-level security. Signed-in users can read the data; admins control sensitive writes.

## Tech stack

- React 18 + TypeScript
- Vite, Tailwind CSS 4, React Router, TanStack Query
- Chart.js, date-fns, Heroicons
- Supabase: Postgres, Auth, RLS, and Edge Functions
- Static hosting — Vercel config is included, but any SPA host works

## Getting started

You need Node 18+, npm, and a Supabase project.

### 1. Install

```bash
git clone <your-fork-url>
cd caga
npm install
```

### 2. Set up Supabase

1. Create a project at [database.new](https://database.new).
2. In the Supabase SQL editor, run `supabase/migrations/0001_init.sql`, then `supabase/migrations/0002_import_helpers.sql`.
3. Deploy the `admin-users` Edge Function:
   - Go to **Edge Functions → Deploy a new function → Via Editor** in the dashboard.
   - Name it exactly `admin-users`.
   - Paste the contents of `supabase/functions/admin-users/index.ts`.
   - Click **Deploy function**.
   - Leave JWT verification enabled. Supabase injects the URL and service credentials automatically; no extra secrets are needed.

### 3. Configure the app

```bash
cp .env.example .env
```

Fill in the two values from **Settings → API** in your Supabase dashboard:

```env
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-or-publishable-key
```

### 4. Create the first admin

Create the login first in **Authentication → Users → Add user** (email + password, auto-confirm), then link a profile from the SQL editor:

```sql
insert into public.profiles (auth_id, name, email, role)
select id, 'Admin', email, 1
from auth.users
where email = 'you@example.com';
```

Log in at `/login` with that account, then add everyone else from the **Users** page.

### 5. Run locally

```bash
npm run dev
```

Open <http://localhost:5173>.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Preview the production build |

A one-time importer for JSON backups lives in `scripts/`. It preserves IDs, roles, and passwords, and expects `SUPABASE_SERVICE_ROLE_KEY` to be set in `.env`.

## Deployment

The app builds to a static `dist/` folder. On Vercel, import the repository, select **Vite**, and add the two `VITE_` variables above. `vercel.json` rewrites unknown routes to `index.html` so client-side routing works. On Netlify or Cloudflare Pages, add the equivalent SPA fallback (`/*` → `/index.html`).

## Project layout

```text
src/
  components/   shared UI, charts, and forms
  lib/          Supabase client, auth, data model, and statistics
  pages/        one file per route
supabase/
  migrations/   schema, RLS policies, and database helpers
  functions/    the admin-users Edge Function
scripts/        backup import utility
```

## Design notes

- All statistics are computed in the browser from five tables, so there is no server-side cache to maintain.
- The "Behind the Scenes" fact reports rows processed in the browser instead of SQL queries.
- Two-factor authentication is not implemented.

## Contributing

1. Fork the repository and create a branch.
2. Make sure `npm run build` passes.
3. Open a pull request with a short description; include screenshots for UI changes.

## License

Released under the MIT License. See [LICENSE](LICENSE).
