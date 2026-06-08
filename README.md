# Chancha

Group financial coordination app. **Coordination layer only — no money custody.**

This repository is the **web-focused MVP**: database, shared logic, API, and the public invite web app. The React Native mobile app is intentionally out of scope for now.

## Structure

```
chancha/
├── apps/
│   └── web/             # Next.js — public invite links (no account needed)
├── packages/
│   ├── api/             # Node.js + Express — business logic
│   ├── db/              # Supabase schema, migrations, RLS policies
│   └── shared/          # Types, constants, balance & slug utils
└── infra/
    └── fly.toml         # Fly.io config
```

## Quick start

```bash
# 1. Install
npm install

# 2. Configure env
cp .env.example packages/api/.env
cp .env.example apps/web/.env.local
# fill in Supabase + Twilio values

# 3. Run migrations against your Supabase Postgres
npm run db:migrate

# 4. Run the stack (two terminals)
npm run dev:api    # http://localhost:3000
npm run dev:web    # http://localhost:3001
```

## What's implemented (functional core)

- **packages/shared** — types, constants, `computeBalance`, `generateSlug` (fully implemented + unit-testable).
- **packages/db** — SQL migrations: schema, RLS policies, indexes.
- **packages/api** — Express server with all documented endpoints, JWT auth middleware, Supabase service client, balance computation, and a Twilio/WhatsApp notification service (no-op safe fallback when creds are absent).
- **apps/web** — Next.js App Router. Public SSR invite page at `/c/[slug]` + the guest "Ya pagué" flow.

Notifications and realtime are wired but degrade gracefully without external credentials, so the core path runs locally with just Supabase configured.

## Endpoints

Base: `/v1`. See `packages/api/src/routes/` and the source spec in `docs/` for the full list.
