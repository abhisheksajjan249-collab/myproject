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

-- ── Engagement features (additive; auto-created by ensureSchema too) ─────────

-- Optional birthday for celebration reminders (employee-managed).
alter table people add column if not exists birth_date date;

-- Employee feedback & suggestions. For anonymous submissions, author_id and
-- author_name are NULL so there is no way to identify the submitter.
create table if not exists feedback (
  id          text primary key,
  author_id   text,
  author_name text,
  anonymous   boolean default false,
  category    text default 'general',
  message     text not null,
  status      text default 'new',
  hr_response text default '',
  created_at  timestamptz not null default now()
);

-- HR-issued recognition shown on employee profiles / the feed.
create table if not exists recognitions (
  id         text primary key,
  person_id  text references people(id) on delete cascade,
  category   text default 'contribution',
  message    text not null,
  given_by   text default 'HR',
  created_at timestamptz not null default now()
);

-- HR tasks & reminders (document checks, probation reviews, follow-ups).
create table if not exists hr_tasks (
  id                text primary key,
  title             text not null,
  description       text default '',
  assignee          text default '',
  related_person_id text,
  due_date          date,
  priority          text default 'medium',
  status            text default 'pending',
  created_by        text default '',
  created_at        timestamptz not null default now()
);

create index if not exists idx_recognitions_person on recognitions(person_id);
create index if not exists idx_feedback_status on feedback(status);
create index if not exists idx_tasks_status on hr_tasks(status);

-- ── Module: Leave Balance Management (migration 001) ─────────────────────────

-- Per-person, per-year entitlement overrides. "Used" is computed from approved
-- rows in `leaves`; defaults apply when no row exists here.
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

-- Company holiday calendar (HR-managed, readable by everyone).
create table if not exists holidays (
  id           text primary key,
  holiday_date date not null,
  name         text not null,
  created_at   timestamptz not null default now()
);
create index if not exists idx_holidays_date on holidays(holiday_date);

-- ── Module: Employee photos & documents (migration 002) ──────────────────────
-- File bytes live in Vercel Blob (private store); Postgres stores only metadata.
create table if not exists documents (
  id           text primary key,
  person_id    text not null,
  category     text default 'other',
  filename     text not null,
  pathname     text not null,
  url          text not null,
  content_type text default '',
  size         integer default 0,
  uploaded_by  text default '',
  created_at   timestamptz not null default now()
);
create index if not exists idx_documents_person on documents(person_id);

alter table people add column if not exists photo_url text;
alter table people add column if not exists photo_pathname text;

-- ── Module: Notifications (migration 003) ────────────────────────────────────
create table if not exists notifications (
  id           text primary key,
  recipient_id text not null,
  type         text not null,
  title        text not null,
  body         text default '',
  link         text default '',
  read         boolean default false,
  created_at   timestamptz not null default now()
);
create index if not exists idx_notifications_recipient on notifications(recipient_id, read);

-- ── Half-day leaves (migration 004) ─────────────────────────────────────────
-- 'full' | 'first_half' | 'second_half' (half-day applies to single-day leaves)
alter table leaves add column if not exists day_portion text default 'full';
