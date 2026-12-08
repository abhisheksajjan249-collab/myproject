-- Migration 001 — Leave Balance Management (additive, idempotent, non-destructive)
-- Apply with:  neon sql -f db/migrations/001_leave_balance.sql
-- (The API also auto-creates these via ensureSchema, so this is optional but
--  recommended for an explicit, auditable migration history.)

create table if not exists leave_balances (
  id         text primary key,
  person_id  text not null,
  year       integer not null,
  type       text not null,
  entitled   integer default 0,
  created_at timestamptz not null default now()
);

create unique index if not exists uq_leave_balances
  on leave_balances (person_id, year, type);

create table if not exists holidays (
  id           text primary key,
  holiday_date date not null,
  name         text not null,
  created_at   timestamptz not null default now()
);

create index if not exists idx_holidays_date on holidays(holiday_date);
