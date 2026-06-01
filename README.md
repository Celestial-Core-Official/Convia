# CheapKeyz V2

CheapKeyz V2 is a Vite + React + Supabase + Vercel app. It was ported from the original CheapKeyz zip while preserving the existing visuals and interactions, then reorganized into a normal React project structure.

## Stack

- Vite
- React 18
- TypeScript config for the app/tooling
- Supabase JS client
- Vercel config

## Project Structure

```text
src/
  app/                  App shell, routing, auth gate, data bootstrap
  components/           Shared UI atoms and layout pieces
  dashboard/            Admin dashboard shell
    sections/           Products, tickets, appearance, settings
  data/                 Browser bootstrap defaults
  lib/                  Supabase client and CheapKeyz data mappers
  pages/                Public/customer pages
    legal/              Terms and privacy pages
    system/             Maintenance and 404 pages
  styles/               Global CSS/design system
supabase/
  schema.sql            Database schema, RLS policies, grants
public/                 Static assets
```

## Environment

Copy `.env.example` to `.env` and fill in:

```env
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
```

Only `VITE_*` variables are exposed to the frontend. `SUPABASE_SERVICE_ROLE_KEY` is used only by Vercel API functions in `/api`; never rename it to `VITE_*`.

## Supabase

The schema lives in `supabase/schema.sql`. It includes:

- site settings and appearance
- categories
- products
- product variations
- user profiles
- admin members
- orders
- licenses
- support tickets and messages
- status incidents
- dashboard events

RLS is enabled on public tables, with public read policies only for storefront-safe data and authenticated/admin policies for private data.

Apply the schema in your Supabase SQL editor or through your preferred Supabase migration flow.

## Scripts

```bash
npm install
npm run dev
npm run dev:vercel
npm run build
npm run preview
```

`npm run build` runs TypeScript project checks and creates the Vite production build in `dist/`.

Use `npm run dev` for frontend-only work. Use `npm run dev:vercel` when you need `/api` routes and dashboard database writes locally.

## Data Flow

`src/lib/cheapkeyz-data.ts` calls `/api/store` and normalizes the response into the existing `window.CK` shape used by the ported UI. The app waits for that load in `src/app/App.jsx` before rendering pages.

Dashboard product and settings edits call `/api/admin`, which uses the Supabase service role key server-side. Writes require a logged-in Supabase user that exists in `admin_members`.

To make yourself an admin, insert your Supabase `auth.users.id` or Discord provider id into `admin_members` after applying the schema. The browser never receives the service role key.

## Deployment

The app is configured for Vercel with `vercel.json`. Set the same Supabase environment variables in Vercel project settings before deploying.

## Notes

- The visual design is intentionally preserved from the original CheapKeyz file.
- The current router is app-state/hash/path based, not React Router.
- Empty Supabase tables render as empty dynamic states instead of falling back to mock products.
