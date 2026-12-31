# @profile-hub/api

The Hono API behind the public site and the administrator console.

Dependencies are installed once from the repository root, because this workspace is part of a Bun
workspace:

```bash
bun install
```

Run the checks from this directory:

```bash
bun run lint
bun run typecheck
bun run test
```

Start it on <http://localhost:3001>:

```bash
cp .env.example .env
bun run dev
```

`/api/health` tells whether the API works, and `/openapi.json` describes it for the clients that the
frontends generate with `bun run api:generate`.

## Structure

It runs on Cloudflare Workers, so the application code uses no `Bun.*` API.

| Path                  | Role                                                                     |
| --------------------- | ------------------------------------------------------------------------ |
| `src/index.ts`        | Entry point of the Worker                                                |
| `src/app.ts`          | Middleware and routes                                                    |
| `src/routes`          | HTTP: validates the request, calls a use case, describes itself          |
| `src/usecases`        | What the application does, and the repositories it needs                 |
| `src/infrastructures` | Those repositories on D1                                                 |
| `src/errors`          | `ApplicationError` for expected failures, and the one shape of an answer |

## Database

`src/infrastructures/db/schema.ts` defines the tables for Cloudflare D1. The local database lives in
`.wrangler/`. Delete that directory to start again.

| Command               | Description                                                        |
| --------------------- | ------------------------------------------------------------------ |
| `bun run db:generate` | Write a migration to `drizzle/` after the schema changed           |
| `bun run db:migrate`  | Apply the migrations to the local database                         |
| `bun run db:seed`     | Fill the empty local database with invented data for both sections |
