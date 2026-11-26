# Cagatori

React + Tailwind + Supabase port of the Laravel/Livewire coffee tracker. No server to run: the site is a static
bundle (Vercel) and the database, login and access rules live in Supabase (free tier).

## Setup

1. Create a Supabase project.
2. SQL editor: run `supabase/migrations/0001_init.sql`, then `0002_import_helpers.sql`.
3. Deploy the user-management function (needs the Supabase CLI):
   `supabase functions deploy admin-users`
4. Copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`.
5. Import the old data (keeps ids, roles and passwords). Export it from the old app with
   `/backup?token=...`, add `SUPABASE_SERVICE_ROLE_KEY=...` to `.env`, then:
   `npm run import:laravel -- path/to/backup.json`
6. `npm install && npm run dev`

## Deploy on Vercel

Import the repo, framework "Vite", add the two `VITE_` env vars. `vercel.json` rewrites all routes to `index.html`.

## Differences from the Laravel version

- Two-factor auth was never enabled in the old app, so it is not ported.
- The "Behind the Scenes" fact now reports rows crunched in the browser instead of SQL queries.
- All statistics are computed in the browser from the five tables (no server-side cache needed at this data size).
