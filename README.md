# Saint Francis Dofredo LMS

A production-ready starter for a modern Learning Management & Analytics Platform built with Next.js 15, TypeScript, Tailwind CSS, Shadcn UI, and Supabase.

## What is included

- `Next.js 15` with App Router
- `TypeScript` configuration with path aliases
- `Bootstrap CSS` with custom global styling
- `ESLint` and `Prettier` setup
- `Supabase` client bootstrap
- Folder structure separated into `components`, `features`, `hooks`, `services`, `utils`, and `database`

## Setup

1. Copy `.env.example` to `.env.local`
2. Add your Supabase URL and keys
3. Install dependencies

```bash
npm install
```

4. Run development server

```bash
npm run dev
```

## Project structure

- `app/` — Next.js page and layout entrypoints
- `components/` — reusable UI elements
- `features/` — domain-specific feature modules
- `hooks/` — custom React hooks
- `services/` — Supabase and backend integration logic
- `utils/` — shared helpers and utilities
- `lib/` — platform-level clients and SDK wrappers
- `database/` — schema, typed table models, and initialization SQL

## Notes

- Keep UI elements under `components/ui` for Shadcn-style composable primitives.
- Use `lib/supabaseClient.ts` for a single source of truth for Supabase access.
- Add business logic to `features/*` so domain behavior stays decoupled from presentation.
