# Finance dashboard API

Backend for a finance dashboard: **users & roles**, **financial records (CRUD + filters)**, **aggregated dashboard endpoints**, **JWT auth**, and **role-based access control** (RBAC).

Stack: **Node.js**, **TypeScript**, **Fastify 5**, **Prisma 6**, **SQLite**, **Zod** validation, **bcrypt** password hashing.

## Quick start

```bash
cp .env.example .env
npm install
npx prisma migrate dev
npx prisma db seed
npm run dev
```

Server defaults to `http://localhost:3000`. Health check: `GET /health`.

### Environment

| Variable       | Description                                      |
|----------------|--------------------------------------------------|
| `DATABASE_URL` | SQLite URL, e.g. `file:./dev.db` (relative to `prisma/`) |
| `JWT_SECRET`   | At least 16 characters; used to sign JWTs        |
| `PORT`         | Optional; default `3000`                         |
| `HOST`         | Optional; default `0.0.0.0`                    |

## Seeded users (after `db seed`)

All use password **`password123`**:

| Role    | Email               |
|---------|---------------------|
| ADMIN   | `admin@example.com` |
| ANALYST | `analyst@example.com` |
| VIEWER  | `viewer@example.com`  |

## Authentication

`POST /auth/login` with JSON `{ "email", "password" }` returns `{ accessToken, user, ... }`.

Send `Authorization: Bearer <accessToken>` on protected routes.

Inactive users cannot log in and cannot use the API with an old token (checked against the database on each request).

## Role model (assumptions)

Aligned with the assignment’s **Viewer / Analyst / Admin** idea:

| Capability                         | VIEWER | ANALYST | ADMIN |
|------------------------------------|:------:|:-------:|:-----:|
| Dashboard summaries & trends       |   ✓    |    ✓    |   ✓   |
| List / get raw **financial records** |   ✗    |    ✓    |   ✓   |
| Create / update / delete records   |   ✗    |    ✗    |   ✓   |
| User management (`/users`…)        |   ✗    |    ✗    |   ✓   |

**Assumption:** “Viewer = dashboard only” is implemented as: viewers **cannot** call `GET /records` or `GET /records/:id`; they still see **aggregates** and **recent activity** via `/dashboard/*` (sufficient for a read-only dashboard UI).

## API overview

### Auth

- `POST /auth/login` — public.

### Users (ADMIN only, except `/users/me`)

- `GET /users/me` — current user (any authenticated active user).
- `GET /users` — list users.
- `GET /users/:id` — get one user.
- `POST /users` — create user (`email`, `password` min 8 chars, `role`, optional `name`, `status`).
- `PATCH /users/:id` — update user (partial).

### Financial records

- `GET /records` — **ANALYST, ADMIN**; query: `from`, `to`, `category`, `type`, `limit` (1–100, default 20), `offset` (default 0).
- `GET /records/:id` — **ANALYST, ADMIN**.
- `POST /records` — **ADMIN**; body: `amount` (> 0), `type` (`INCOME` | `EXPENSE`), `category`, `date`, optional `notes`.
- `PATCH /records/:id` — **ADMIN**; partial body.
- `DELETE /records/:id` — **ADMIN**; **soft delete** (`deletedAt` set).

### Dashboard (VIEWER, ANALYST, ADMIN)

All support optional `from` and `to` (ISO dates) to filter by `FinancialRecord.date`.

- `GET /dashboard/summary` — total income, total expenses, net balance, counts.
- `GET /dashboard/by-category` — per-category income / expense / net.
- `GET /dashboard/trends?granularity=week|month` — bucketed trends (default `month`).
- `GET /dashboard/recent?limit=…` — recent non-deleted entries (default limit 10); optional same `from`/`to` as other dashboard routes.

## Validation & errors

- Request bodies and query parameters are validated with **Zod**; failures return **400** with `{ "error": "...", "code": "VALIDATION_ERROR" }`.
- Auth failures: **401**; RBAC / inactive account: **403** with a short message and optional `code`.
- Missing resources: **404**.

## Data model (high level)

- **User**: `email`, `passwordHash`, optional `name`, `role`, `status` (`ACTIVE` | `INACTIVE`).
- **FinancialRecord**: `amount` (decimal), `type`, `category`, `date`, optional `notes`, `createdBy` user, `deletedAt` for soft delete.

SQLite file is created next to the Prisma schema when using `file:./dev.db` (typically `prisma/dev.db`).

## Scripts

| Script        | Purpose                |
|---------------|------------------------|
| `npm run dev` | Dev server with reload |
| `npm run build` / `npm start` | Production build & run |
| `npx prisma migrate dev` | Apply migrations (dev) |
| `npx prisma db seed` | Seed demo users + sample records |

## Tradeoffs & optional enhancements

- **SQLite**: simple, no separate DB server; fine for the assignment and local demos.
- **JWT**: stateless tokens; each request still loads the user to enforce **ACTIVE** status and existence.
- **Soft delete**: records stay in the DB for auditability; list/detail queries exclude `deletedAt != null`.
- Not implemented (listed as optional in the brief): pagination on dashboard lists, rate limiting, formal OpenAPI file, automated tests — can be added on top of this structure.

## License

Assessment / portfolio use.
