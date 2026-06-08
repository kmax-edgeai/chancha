# Chancha — Architecture (web MVP)

Coordination layer only. No money custody.

## Components

- **apps/web** — Next.js (App Router). Public, no-auth invite pages at `/c/[slug]`. SSR fetches the invite payload from the API and renders a summary card + the guest "Ya pagué" form. The form posts to the API's public, IP-rate-limited endpoint.
- **packages/api** — Node + Express, `/v1` namespace. JWT auth middleware validates Supabase tokens. Uses the Supabase service-role client and enforces authorization in the API layer (admin/member checks). Balance is always computed, never stored.
- **packages/db** — SQL migrations: schema, RLS policies, indexes. RLS protects direct client/Realtime access; the API bypasses it via the service role.
- **packages/shared** — Types, constants, `computeBalance`, `generateSlug`. Consumed by both api and web.

## Request flow (guest invite)

```
Guest → GET  /c/:slug            (web SSR)
web   → GET  /v1/chanchas/invite/:slug   (api, public)
Guest → POST /v1/public/c/:slug/aportes  (api, public, rate-limited)
api   → creates guest participant + pending aporte + queued notification
Admin → PATCH /v1/chanchas/:id/aportes/:aid  (confirm)
```

## Auth model

- Registered users authenticate via Supabase Auth; the mobile/registered clients send `Authorization: Bearer <supabase_jwt>`.
- The API verifies the JWT signature with `SUPABASE_JWT_SECRET` and reads `sub` as `auth.uid()`.
- Guests never authenticate. The public router exposes only the invite read and the guest aporte submission, both rate-limited.

## Out of scope (this build)

React Native mobile app, push notifications, Splitwise-style debt minimization, Yape/Plin APIs, recurring chanchas, reputation, money custody, in-app chat.
