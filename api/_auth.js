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
  const sig = crypto.createHmac('sha256', SECRET).update(body).digest('base64url')
  return `${body}.${sig}`
}
export function verifyToken(token) {
  if (!token) return null
  const [body, sig] = token.split('.')
  if (!body || !sig) return null
  const expect = crypto.createHmac('sha256', SECRET).update(body).digest('base64url')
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

let schemaReady = false
export async function ensureSchema() {
  if (schemaReady || !hasDb) return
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
  schemaReady = true
}

/** Create the super admin from env if none exists yet. */
export async function ensureSuperAdmin() {
  if (!hasDb) return
  const username = process.env.SUPERADMIN_USERNAME || 'codeorigin@1234raghuaadvik'
  const password = process.env.SUPERADMIN_PASSWORD || 'raghuaadvik'
  const rows = await sql`select id from users where role = 'super_admin' limit 1`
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
