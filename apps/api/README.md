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

The endpoints are not present yet, so `bun run dev` has nothing to start.

## Database

`src/infrastructures/db/schema.ts` defines the tables for Cloudflare D1. The local database lives in
`.wrangler/`. Delete that directory to start again.

| Command               | Description                                                        |
| --------------------- | ------------------------------------------------------------------ |
| `bun run db:generate` | Write a migration to `drizzle/` after the schema changed           |
| `bun run db:migrate`  | Apply the migrations to the local database                         |
| `bun run db:seed`     | Fill the empty local database with invented data for both sections |
