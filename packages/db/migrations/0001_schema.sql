-- 0001_schema.sql — Chancha core schema
-- Run against Supabase Postgres.

create extension if not exists "pgcrypto";

-- ── users ───────────────────────────────────────────────
create table if not exists users (
  id          uuid primary key default gen_random_uuid(),
  email       text unique,
  phone       text,
  name        text,
  avatar_url  text,
  created_at  timestamptz default now()
);

-- ── chanchas ────────────────────────────────────────────
create table if not exists chanchas (
  id               uuid primary key default gen_random_uuid(),
  name             text not null,
  description      text,
  type             text check (type in (
                     'split_fijo', 'meta_libre', 'gasto_corriente', 'acumulativa'
                   )),
  currency         text default 'PEN',
  goal_amount      numeric(12,2),
  amount_per_head  numeric(12,2),
  status           text default 'activa' check (status in (
                     'borrador', 'activa', 'cerrada', 'liquidada'
                   )),
  event_date       date,
  invite_slug      text unique not null,
  created_by       uuid references users(id),
  created_at       timestamptz default now()
);

-- ── participants ────────────────────────────────────────
create table if not exists participants (
  id                  uuid primary key default gen_random_uuid(),
  chancha_id          uuid references chanchas(id) on delete cascade,
  user_id             uuid references users(id),         -- null if guest
  display_name        text not null,
  role                text default 'member' check (role in ('admin', 'member')),
  assigned_amount     numeric(12,2),
  contribution_status text default 'pending' check (contribution_status in (
                        'pending', 'confirmed', 'verified'
                      )),
  created_at          timestamptz default now()
);

-- ── aportes (contributions) ─────────────────────────────
create table if not exists aportes (
  id              uuid primary key default gen_random_uuid(),
  chancha_id      uuid references chanchas(id) on delete cascade,
  participant_id  uuid references participants(id),
  amount          numeric(12,2) not null,
  method          text check (method in ('yape','plin','efectivo','transferencia')),
  receipt_url     text,
  registered_by   uuid references users(id),
  status          text default 'pending' check (status in ('pending','confirmed')),
  note            text,
  created_at      timestamptz default now()
);

-- ── gastos (expenses) ───────────────────────────────────
create table if not exists gastos (
  id              uuid primary key default gen_random_uuid(),
  chancha_id      uuid references chanchas(id) on delete cascade,
  description     text not null,
  amount          numeric(12,2) not null,
  paid_by         uuid references participants(id),
  category        text check (category in (
                    'comida','transporte','local','bebidas','otros'
                  )),
  receipt_url     text,
  registered_by   uuid references users(id),
  created_at      timestamptz default now()
);

-- ── notifications_log ───────────────────────────────────
create table if not exists notifications_log (
  id              uuid primary key default gen_random_uuid(),
  chancha_id      uuid references chanchas(id),
  participant_id  uuid references participants(id),
  type            text,
  channel         text,
  status          text default 'pending',
  sent_at         timestamptz,
  created_at      timestamptz default now()
);
