# Supabase Setup & Migration Guide (FLAT EARTH)

This repository does **not** run remote migrations automatically. Follow these steps to configure your Supabase project (`https://wpvirilpiaockhflymmz.supabase.co`).

## 1. Apply Database Migrations

### Option A: Supabase SQL Editor (recommended if you don't use the CLI)

Open **Supabase Dashboard → SQL Editor → New query**, and run each file **in order**:

1. `supabase/migrations/0001_initial_schema.sql` — Tables, constraints, and default categories.
2. `supabase/migrations/0002_functions_and_triggers.sql` — `is_admin()`, role-escalation protection, auto-profile trigger, full-text search vector trigger, editorial flag protection, and admin RPCs.
3. `supabase/migrations/0003_rls_policies.sql` — Enables Row Level Security on every table with least-privilege policies.
4. `supabase/migrations/0004_storage_policies.sql` — Creates `article-media` (public, 10 MB), `avatars` (public, 5 MB), and `documents` (private, 20 MB) buckets with owner-scoped policies.
5. `supabase/migrations/0005_indexes_and_search.sql` — Performance indexes and `search_published_articles` RPC.

### Option B: Supabase CLI

```bash
supabase login
supabase link --project-ref wpvirilpiaockhflymmz
supabase db push
```

## 2. Create Your First Administrator (Safely)

1. Sign up normally in the Flat Earth web app so your user exists in `auth.users` and `public.profiles`.
2. In **Supabase Dashboard → SQL Editor**, run:

```sql
UPDATE public.profiles
SET role = 'admin'
WHERE username = 'your_username';
```

Never expose the `service_role` key in frontend code or add a public "become admin" endpoint. Normal users are blocked from modifying `profiles.role` by the `trg_profiles_prevent_role_change` trigger.

## 3. Auth Configuration (Recommended)

In **Supabase Dashboard → Authentication → URL Configuration**:
- Set **Site URL** to your deployed domain (e.g. `https://your-app.vercel.app`) or `http://localhost:5173` for local dev.
- Add redirect URLs for password reset:
  - `http://localhost:5173/settings`
  - `https://your-app.vercel.app/settings`

## 4. Legacy Data Note

These migrations are **non-destructive**: if your Supabase project already has legacy `posts` or `reactions` tables or a `media` bucket from the earlier MVP, they are left completely untouched.
