# FLAT EARTH

A general-purpose digital publication and open blogging platform wrapped in humorous, mysterious, classified-file aesthetics.

> **Note:** Despite the name, Flat Earth has nothing to do with promoting flat-earth theories. Anyone can publish articles about technology, science, design, essays, culture, history, humor, or any other topic.

## Tech Stack

- **Frontend:** React 18, Vite 5, React Router 6, Tailwind CSS 3, Framer Motion, Lucide Icons
- **Editor:** Tiptap (JSONB document storage with safe declarative React rendering — no `dangerouslySetInnerHTML`)
- **Backend / Database / Auth / Storage:** Supabase (PostgreSQL, Row Level Security, Full-Text Search, Storage Buckets)

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and set your Supabase credentials:
   ```env
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=sb_publishable_your_key_here
   ```
3. Apply the SQL migrations in `supabase/migrations/` (see [supabase/README.md](supabase/README.md)).
4. Start the dev server:
   ```bash
   npm run dev
   ```

## Scripts

- `npm run dev` — Start Vite development server
- `npm run build` — Build production bundle into `dist/`
- `npm run preview` — Preview production build locally

## Vercel Deployment

1. Import this repository into Vercel.
2. Framework preset: **Vite**.
3. Build command: `npm run build` | Output directory: `dist`.
4. Add environment variables in Vercel Project Settings:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. `vercel.json` is already configured with SPA fallback rewrites and security headers.
