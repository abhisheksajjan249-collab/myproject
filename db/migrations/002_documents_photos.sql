-- Migration 002 — Employee photos & documents (additive, idempotent)
-- Files live in Vercel Blob (private store); this stores only metadata + the
-- blob pathname/url. Apply with: neon sql -f db/migrations/002_documents_photos.sql

create table if not exists documents (
  id           text primary key,
  person_id    text not null,
  category     text default 'other',
  filename     text not null,
  pathname     text not null,   -- blob pathname (namespaced by person)
  url          text not null,   -- blob url (fetched server-side / signed for reads)
  content_type text default '',
  size         integer default 0,
  uploaded_by  text default '',
  created_at   timestamptz not null default now()
);
create index if not exists idx_documents_person on documents(person_id);

-- Employee profile photo (blob url + pathname). Nullable; initials avatar used
-- until a photo is set.
alter table people add column if not exists photo_url text;
alter table people add column if not exists photo_pathname text;
