# STEAM-CCW Learning Platform

A full-stack Learning Management & Analytics Platform built with Next.js 15, TypeScript, Bootstrap 5, and local SQLite (`node:sqlite`) with Supabase-compatible client adapters.

## Key Features

- **Role-Based Workspaces & RBAC:** Separate Student (`/dashboard`), Instructor (`/instructor`), and Administrator (`/admin`) portals with signed HTTP-only session cookies (`lib/sessionToken.ts`) and route middleware protection (`middleware.ts`).
- **Student Portal:** Live course enrollments, course/lesson viewer modals, lesson discussion comments, auto-graded assessments, printable certificates, profile & password settings (`/dashboard/profile`), and interactive 3D **AR Labs**.
- **Instructor Portal:** Full CRUD Course, Module, and Lesson builder, local lesson asset upload (`/api/lms/upload`), Assessment & Question Bank builder with draft/publish toggles, Submission Grading Queue, and course announcements.
- **Administrator Console:** Full CRUD User & Role management (`/api/admin/users`) with search & role filters, Institution management, Content Moderation (publish/unpublish), live SQLite Analytics, and Reports.
- **STEAM-CCW AI Assistant:** Built-in interactive assistant (`components/ai-chatbot.tsx`) with quick prompts and intent matching.

## Local Demo Accounts

Seeded automatically into `database/local.sqlite` (password: `Password123!`):

| Role | Email | Workspace |
| --- | --- | --- |
| Student | `student@saintfrancis.edu` | `/dashboard` |
| Instructor | `instructor@saintfrancis.edu` | `/instructor` |
| Administrator | `admin@saintfrancis.edu` | `/admin` |

## Setup & Scripts

```bash
npm install
npm run dev
```

Verification commands:

```bash
npm test          # Run Node native unit tests (tests/*.test.ts)
npm run test:e2e  # Run Playwright E2E browser tests (e2e/*.spec.ts)
npm run typecheck
npm run lint
npm run build
```

## Project Structure

- `app/` — Next.js App Router pages and REST API routes (`app/api/*`)
- `components/` — Reusable UI primitives (`components/ui/*`), header, theme toggle, STEAM-CCW AI
- `features/` — Domain modules (`auth/`, `dashboard/`, `ar/`)
- `services/` — Client API service modules
- `lib/` — Local SQLite DB, client adapter, session tokens, auth helpers, chatbot intents
- `database/` — Schema definitions (`database/schema.ts`) and SQLite storage
- `tests/` — Automated unit test suites
- `screenshot/` — Client review screenshots across all 24 pages
