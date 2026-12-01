-- CodeOrigin.AI HR — Postgres schema (Neon)
-- Apply with:  neon sql -f db/schema.sql     (or paste into the Neon SQL editor)

create table if not exists people (
  id           text primary key,
  role         text not null check (role in ('employee','intern')),
  first_name   text not null,
  last_name    text not null,
  email        text not null,
  phone        text not null default '',
  department   text not null default '',
  position     text not null default '',
  location     text not null default '',
  status       text not null default 'onboarding',
  start_date    date,
  avatar_color text not null default 'from-brand-600 to-accent-400',
  username     text,
  password     text,                 -- NOTE: hash before production (see api/_auth notes)
  employment_type text,
  salary       integer,
  manager      text,
  mentor       text,
  duration_months integer,
  stipend      integer,
  university   text,
  created_at   timestamptz not null default now()
);

create table if not exists leaves (
  id          text primary key,
  person_id   text not null references people(id) on delete cascade,
  type        text not null,
  from_date   date not null,
  to_date     date not null,
  reason      text not null default '',
  status      text not null default 'pending',
  created_by  text not null default 'hr',
  created_at  timestamptz not null default now()
);

create table if not exists announcements (
  id         text primary key,
  title      text not null,
  body       text not null,
  tone       text not null default 'info',
  author     text not null default 'HR Admin',
  created_at timestamptz not null default now()
);

create index if not exists idx_leaves_person on leaves(person_id);
create index if not exists idx_leaves_dates on leaves(from_date, to_date);
