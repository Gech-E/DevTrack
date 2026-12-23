# DevTrack

Personal developer learning and task management application.

This repository is a **pnpm monorepo** with a Next.js frontend (`apps/web`) and a NestJS API (`apps/api`).

## Stack

- Next.js + TypeScript + Tailwind CSS + shadcn-style UI primitives
- NestJS + PostgreSQL + Prisma
- JWT access + rotating refresh tokens in **httpOnly cookies**
- Jest (API unit + integration, web RTL)
- Playwright (browser e2e)
- Docker Compose / Railway / Vercel
- GitHub Actions CI
- pnpm workspaces

## Setup

```bash
cp .env.example .env
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local

pnpm install
pnpm db:up
pnpm db:migrate
pnpm db:seed
pnpm dev:api
pnpm dev:web
```

Seed user: `demo@devtrack.local` / `password123`

## Auth (httpOnly cookies)

Login/register set `devtrack_access` (15m) and `devtrack_refresh` (7d, hashed in DB, rotated).  
The browser sends cookies automatically (`credentials: 'include'`). Bearer tokens still work for API tooling/tests.

| Method   | Path                           | Notes                                   |
| -------- | ------------------------------ | --------------------------------------- |
| `POST`   | `/api/v1/auth/register`        | Sets cookies; body `{ user }`           |
| `POST`   | `/api/v1/auth/login`           | Sets cookies; body `{ user }`           |
| `POST`   | `/api/v1/auth/refresh`         | Cookie or body refresh; rotates cookies |
| `POST`   | `/api/v1/auth/logout`          | Revokes + clears cookies                |
| `POST`   | `/api/v1/auth/forgot-password` | Always 202; emails single-use link      |
| `POST`   | `/api/v1/auth/reset-password`  | Resets password + revokes sessions      |
| `GET`    | `/api/v1/auth/me`              | Cookie or Bearer                        |
| `PATCH`  | `/api/v1/auth/me`              | Updates profile display name            |
| `POST`   | `/api/v1/auth/change-password` | Rotates cookies + revokes others        |
| `DELETE` | `/api/v1/auth/me`              | Deletes account + clears cookies        |

## API resources

| Resource       | Base path                                                          |
| -------------- | ------------------------------------------------------------------ |
| Dashboard      | `/api/v1/dashboard`                                                |
| Projects       | `/api/v1/projects` (`?search=`)                                    |
| Tasks          | `/api/v1/projects/:projectId/tasks` (`?status=&priority=&search=`) |
| Learning goals | `/api/v1/goals` (`?status=&projectId=&search=`)                    |

## Deploy

### Docker (local / VPS)

```bash
pnpm deploy:up
pnpm deploy:down
```

Env: `JWT_SECRET`, `CORS_ORIGINS`, `NEXT_PUBLIC_API_URL`

### Railway (API)

1. Create a Railway project from this repo.
2. Add a Postgres plugin; set `DATABASE_URL`.
3. Set `JWT_SECRET`, `CORS_ORIGINS` (your Vercel URL), `API_PORT=3001`.
4. Deploy using the root `Dockerfile` **api** target (or `railway.toml`).
5. Health check: `/health`

### Vercel (Web + API Services)

The root `vercel.json` declares two services in **one Vercel project**:

- `web` (Next.js) serves the site at `/`.
- `api` (NestJS) serves `/api/v1/*` and `/health*` on the same origin.

1. Import this repository in Vercel with Root Directory set to the repository root (`.`) and Framework Preset `Services`.
2. Configure these required production environment variables in Vercel:
   - `DATABASE_URL` — PostgreSQL connection string (`postgres://` or `postgresql://`)
   - `JWT_SECRET` — strong random secret (at least 32 characters, e.g. `openssl rand -base64 48`)
   - `CORS_ORIGINS` — exact `https://` URL of your Vercel deployment (no trailing slash or wildcard)
   - `WEB_APP_URL` — exact `https://` URL of your Vercel deployment (used in password-reset links)
   - Optional: `MAIL_TRANSPORT=resend`, `RESEND_API_KEY`, `MAIL_FROM`, `NEXT_PUBLIC_CONTACT_EMAIL`
3. Leave `NEXT_PUBLIC_API_URL` unset for same-origin Vercel Services mode (the browser calls relative `/api/v1` paths). Only set it if hosting the API on a separate origin (e.g. Railway).
4. Run `pnpm --filter @devtrack/api prisma:deploy` once against your production database before serving traffic.

## Tests

```bash
pnpm test
pnpm test:e2e:api
pnpm test:e2e
```

## Features

- Overview dashboard with task progress, overdue & upcoming deadlines, recent projects, and active goals
- Project CRUD with search, progress bars, linked learning goal badges, and task counts
- Task CRUD with descriptions, priorities, due dates, overdue highlights, filters, and List / Board views
- Learning goals CRUD with status/search filters, target dates, overdue highlights, and project linking
- Full auth lifecycle: register, login, httpOnly cookie sessions with rotating refresh tokens, forgot/reset password, profile editing, password change, and permanent account deletion
- Privacy policy (`/privacy`), Terms of Service (`/terms`), custom 404/error pages, accessible dialogs, and toast notifications
