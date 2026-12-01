-- CodeOrigin.AI HR — Postgres schema (Neon).
-- The API also auto-creates these on first request (ensureSchema), so running
-- this manually is optional. Apply with: neon sql -f db/schema.sql

create table if not exists users (
  id            text primary key,
  username      text unique not null,
  password_hash text not null,
  role          text not null check (role in ('super_admin','hr')),
  name          text not null default '',
  created_at    timestamptz not null default now()
);

create table if not exists people (
  id            text primary key,
  role          text not null check (role in ('employee','intern')),
  first_name    text not null,
  last_name     text not null,
  email         text not null,
  phone         text default '',
  department    text default '',
  position      text default '',
  location      text default '',
  status        text default 'onboarding',
  start_date    date,
  avatar_color  text default 'from-brand-600 to-accent-400',
  username      text,
  password_hash text,
  employment_type text,
  salary        integer,
  manager       text,
  mentor        text,
  duration_months integer,
  stipend       integer,
  university    text,
  created_by    text,
  created_at    timestamptz not null default now()
);

create table if not exists leaves (
  id         text primary key,
  person_id  text references people(id) on delete cascade,
  type       text not null,
  from_date  date not null,
  to_date    date not null,
  reason     text default '',
  status     text default 'pending',
  created_by text default 'hr',
  created_at timestamptz not null default now()
);

create table if not exists announcements (
  id         text primary key,
  title      text not null,
  body       text not null,
  tone       text default 'info',
  author     text default 'HR',
  created_at timestamptz not null default now()
);

create index if not exists idx_leaves_person on leaves(person_id);
create index if not exists idx_leaves_dates on leaves(from_date, to_date);
