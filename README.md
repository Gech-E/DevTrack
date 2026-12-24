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

| Method | Path | Notes |
|---|---|---|
| `POST` | `/api/v1/auth/register` | Sets cookies; body `{ user }` |
| `POST` | `/api/v1/auth/login` | Sets cookies; body `{ user }` |
| `POST` | `/api/v1/auth/refresh` | Cookie or body refresh; rotates cookies |
| `POST` | `/api/v1/auth/logout` | Revokes + clears cookies |
| `POST` | `/api/v1/auth/forgot-password` | Always 202; emails single-use link |
| `POST` | `/api/v1/auth/reset-password` | Resets password + revokes sessions |
| `GET` | `/api/v1/auth/me` | Cookie or Bearer |
| `PATCH` | `/api/v1/auth/me` | Updates profile display name |
| `POST` | `/api/v1/auth/change-password` | Rotates cookies + revokes others |
| `DELETE` | `/api/v1/auth/me` | Deletes account + clears cookies |

## API resources

| Resource | Base path |
|---|---|
| Dashboard | `/api/v1/dashboard` |
| Projects | `/api/v1/projects` (`?search=`) |
| Tasks | `/api/v1/projects/:projectId/tasks` (`?status=&priority=&search=`) |
| Learning goals | `/api/v1/goals` (`?status=&projectId=&search=`) |

## Deploy

### Docker (local / VPS)

```bash
pnpm deploy:up
pnpm deploy:down
```

Environment variables:

- `JWT_SECRET`
- `CORS_ORIGINS`
- `NEXT_PUBLIC_API_URL`

### Railway (API)

1. Create a Railway project from this repository.
2. Add a PostgreSQL plugin and set `DATABASE_URL`.
3. Set:
   - `JWT_SECRET`
   - `CORS_ORIGINS` — your Vercel URL
   - `API_PORT=3001`
4. Deploy using the root `Dockerfile` **api** target or `railway.toml`.
5. Health check: `/health`

### Vercel (Web + API Services)

The root `vercel.json` declares two services in **one Vercel project**:

- `web` (Next.js) serves the site at `/`.
- `api` (NestJS) serves `/api/v1/*` and `/health*` on the same origin.

#### Vercel setup

1. Import this repository into Vercel.
2. Set the **Root Directory** to the repository root (`.`).
3. Set the **Framework Preset** to `Services`.
4. Configure the following production environment variables:

   - `DATABASE_URL` — PostgreSQL connection string (`postgres://` or `postgresql://`)
   - `JWT_SECRET` — strong random secret, at least 32 characters
   - `CORS_ORIGINS` — exact `https://` URL of your Vercel deployment, without a trailing slash or wildcard
   - `WEB_APP_URL` — exact `https://` URL of your Vercel deployment, used for password-reset links
   - Optional:
     - `MAIL_TRANSPORT=resend`
     - `RESEND_API_KEY`
     - `MAIL_FROM`
     - `NEXT_PUBLIC_CONTACT_EMAIL`

5. Leave `NEXT_PUBLIC_API_URL` **unset** when using same-origin Vercel Services mode.

   The browser will call the API through relative paths such as:

```text
/api/v1/auth/login
/api/v1/projects
/api/v1/goals
```

   Only set `NEXT_PUBLIC_API_URL` if the API is hosted on a separate origin, such as Railway.

6. Run the production Prisma migration once against the production database:

```bash
pnpm --filter @devtrack/api prisma:deploy
```

   Do this as a controlled migration step before enabling application traffic. Avoid automatically applying migrations from every deployment instance.

#### Vercel deployment verification

After deployment, verify:

- `/health`
- User registration
- User login
- Project creation
- Task creation
- Learning goal creation
- Refresh-token rotation
- Logout
- httpOnly authentication cookies
- Authenticated API requests
- Password-reset flow

Deploy a preview first, verify the application, then promote it to production.

The existing Docker Compose, Railway, and local development configurations remain available.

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
- Full auth lifecycle:
  - Register
  - Login
  - httpOnly cookie sessions
  - Rotating refresh tokens
  - Forgot/reset password
  - Profile editing
  - Password change
  - Permanent account deletion
- Privacy policy (`/privacy`)
- Terms of Service (`/terms`)
- Custom 404/error pages
- Accessible dialogs
- Toast notifications