-- Migration 003 — Notification center (additive, idempotent)
-- Apply with: neon sql -f db/migrations/003_notifications.sql

create table if not exists notifications (
  id           text primary key,
  recipient_id text not null,            -- recipient's user/person id (= token sub)
  type         text not null,            -- leave_approved | leave_rejected | leave_requested | recognition | announcement
  title        text not null,
  body         text default '',
  link         text default '',
  read         boolean default false,
  created_at   timestamptz not null default now()
);
create index if not exists idx_notifications_recipient on notifications(recipient_id, read);
