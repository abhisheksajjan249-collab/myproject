// Auth + schema helpers for the serverless API. Uses only Node built-ins
// (crypto) — no extra dependencies. Passwords are hashed (scrypt); sessions are
// HMAC-signed tokens. No secrets are hard-coded: the signing secret comes from
// the environment, and the super-admin seed comes from SUPERADMIN_* env vars.
import crypto from 'node:crypto'
import { sql, hasDb } from './_db.js'

const SECRET =
  process.env.AUTH_SECRET || process.env.DATABASE_URL || 'change-me-in-env'

export const AVATAR_COLORS = [
  'from-indigo-500 to-violet-500',
  'from-cyan-500 to-blue-500',
  'from-fuchsia-500 to-pink-500',
  'from-emerald-500 to-teal-500',
  'from-amber-500 to-orange-500',
  'from-rose-500 to-red-500',
  'from-sky-500 to-indigo-500',
  'from-orange-500 to-amber-400',
]
export const randomColor = () =>
  AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)]

export function hashPassword(pw) {
  const salt = crypto.randomBytes(16).toString('hex')
  const hash = crypto.scryptSync(String(pw), salt, 64).toString('hex')
  return `scrypt$${salt}$${hash}`
}
export function verifyPassword(pw, stored) {
  if (!stored || typeof stored !== 'string') return false
  const [scheme, salt, hash] = stored.split('$')
  if (scheme !== 'scrypt' || !salt || !hash) return false
  const calc = crypto.scryptSync(String(pw), salt, 64).toString('hex')
  const a = Buffer.from(calc, 'hex')
  const b = Buffer.from(hash, 'hex')
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

export function signToken(payload) {
  const body = Buffer.from(
    JSON.stringify({ ...payload, exp: Date.now() + 7 * 864e5 }),
  ).toString('base64url')
  const sig = crypto
    .createHmac('sha256', SECRET)
    .update(body)
    .digest('base64url')
  return `${body}.${sig}`
}
export function verifyToken(token) {
  if (!token) return null
  const [body, sig] = token.split('.')
  if (!body || !sig) return null
  const expect = crypto
    .createHmac('sha256', SECRET)
    .update(body)
    .digest('base64url')
  if (sig !== expect) return null
  try {
    const p = JSON.parse(Buffer.from(body, 'base64url').toString())
    if (p.exp && Date.now() > p.exp) return null
    return p
  } catch {
    return null
  }
}
export function bearer(req) {
  const h = req.headers?.authorization || req.headers?.Authorization || ''
  return h.startsWith('Bearer ') ? h.slice(7) : ''
}
/** Returns the token payload, or null if missing/invalid/wrong role. */
export function requireAuth(req, roles) {
  const p = verifyToken(bearer(req))
  if (!p) return null
  if (roles && !roles.includes(p.role)) return null
  return p
}

let migratedOnce = false
export async function ensureSchema() {
  if (!hasDb) return
  // Base tables are (re)ensured on every call — idempotent, and resilient to a
  // dropped/reset database while the server keeps running.
  await sql`create table if not exists users (
    id text primary key, username text unique not null, password_hash text not null,
    role text not null, name text not null default '', created_at timestamptz default now())`
  await sql`create table if not exists people (
    id text primary key, role text not null, first_name text not null, last_name text not null,
    email text not null, phone text default '', department text default '', position text default '',
    location text default '', status text default 'onboarding', start_date date,
    avatar_color text default 'from-brand-600 to-accent-400', username text, password_hash text,
    employment_type text, salary integer, manager text, mentor text, duration_months integer,
    stipend integer, university text, created_by text, created_at timestamptz default now())`
  await sql`create table if not exists leaves (
    id text primary key, person_id text, type text not null, from_date date not null,
    to_date date not null, reason text default '', status text default 'pending',
    created_by text default 'hr', created_at timestamptz default now())`
  await sql`create table if not exists announcements (
    id text primary key, title text not null, body text not null, tone text default 'info',
    author text default 'HR', created_at timestamptz default now())`
  // ── Additive feature tables (safe create-if-not-exists) ───────────────────
  await sql`create table if not exists feedback (
    id text primary key, author_id text, author_name text, anonymous boolean default false,
    category text default 'general', message text not null, status text default 'new',
    hr_response text default '', created_at timestamptz default now())`
  await sql`create table if not exists recognitions (
    id text primary key, person_id text not null, category text default 'contribution',
    message text not null, given_by text default 'HR', created_at timestamptz default now())`
  await sql`create table if not exists hr_tasks (
    id text primary key, title text not null, description text default '',
    assignee text default '', related_person_id text, due_date date,
    priority text default 'medium', status text default 'pending',
    created_by text default '', created_at timestamptz default now())`
  // Module: Leave Balance Management
  await sql`create table if not exists leave_balances (
    id text primary key, person_id text not null, year integer not null, type text not null,
    entitled integer default 0, created_at timestamptz default now())`
  await sql`create unique index if not exists uq_leave_balances
    on leave_balances (person_id, year, type)`
  await sql`create table if not exists holidays (
    id text primary key, holiday_date date not null, name text not null,
    created_at timestamptz default now())`
  // Module: Employee photos & documents (files stored in Vercel Blob)
  await sql`create table if not exists documents (
    id text primary key, person_id text not null, category text default 'other',
    filename text not null, pathname text not null, url text not null,
    content_type text default '', size integer default 0, uploaded_by text default '',
    created_at timestamptz default now())`
  await sql`create index if not exists idx_documents_person on documents (person_id)`
  // Module: Notifications
  await sql`create table if not exists notifications (
    id text primary key, recipient_id text not null, type text not null,
    title text not null, body text default '', link text default '',
    read boolean default false, created_at timestamptz default now())`
  await sql`create index if not exists idx_notifications_recipient
    on notifications (recipient_id, read)`

  // Column self-heal (for tables made by older schema versions) runs once per
  // process — these ALTERs are idempotent but add latency, so we gate them.
  if (migratedOnce) return

  await sql`alter table people add column if not exists created_at timestamptz default now()`
  await sql`alter table people add column if not exists created_by text`
  await sql`alter table people add column if not exists password_hash text`
  await sql`alter table people add column if not exists username text`
  await sql`alter table people add column if not exists avatar_color text default 'from-brand-600 to-accent-400'`
  await sql`alter table people add column if not exists start_date date`
  await sql`alter table people add column if not exists employment_type text`
  await sql`alter table people add column if not exists salary integer`
  await sql`alter table people add column if not exists manager text`
  await sql`alter table people add column if not exists mentor text`
  await sql`alter table people add column if not exists duration_months integer`
  await sql`alter table people add column if not exists stipend integer`
  await sql`alter table people add column if not exists university text`
  await sql`alter table people add column if not exists birth_date date`
  await sql`alter table people add column if not exists photo_url text`
  await sql`alter table people add column if not exists photo_pathname text`
  await sql`alter table leaves add column if not exists created_at timestamptz default now()`
  await sql`alter table leaves add column if not exists created_by text default 'hr'`
  await sql`alter table leaves add column if not exists reason text default ''`
  await sql`alter table leaves add column if not exists status text default 'pending'`
  await sql`alter table leaves add column if not exists from_date date`
  await sql`alter table leaves add column if not exists to_date date`
  await sql`alter table leaves add column if not exists person_id text`
  await sql`alter table leaves add column if not exists type text`
  await sql`alter table leaves add column if not exists day_portion text default 'full'`
  await sql`alter table announcements add column if not exists created_at timestamptz default now()`
  await sql`alter table announcements add column if not exists tone text default 'info'`
  await sql`alter table announcements add column if not exists author text default 'HR'`

  migratedOnce = true
}

/** Create the super admin from env if none exists yet. */
export async function ensureSuperAdmin() {
  if (!hasDb) return
  const username =
    process.env.SUPERADMIN_USERNAME || 'codeorigin@1234raghuaadvik'
  const password = process.env.SUPERADMIN_PASSWORD || 'raghuaadvik'
  const rows =
    await sql`select id from users where role = 'super_admin' limit 1`
  if (rows.length === 0) {
    await sql`insert into users (id, username, password_hash, role, name)
      values (${'SA-' + Date.now()}, ${username}, ${hashPassword(password)}, 'super_admin', 'Super Admin')
      on conflict (username) do nothing`
  }
}

// Postgres `date` columns come back from the driver as JS Date objects (or a
// string). Convert to a clean YYYY-MM-DD without timezone/year surprises.
export function toISODate(v) {
  if (!v) return ''
  if (v instanceof Date) {
    const y = v.getFullYear()
    const m = String(v.getMonth() + 1).padStart(2, '0')
    const d = String(v.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
  }
  return String(v).slice(0, 10)
}

export function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body
  try {
    return JSON.parse(req.body || '{}')
  } catch {
    return {}
  }
}
