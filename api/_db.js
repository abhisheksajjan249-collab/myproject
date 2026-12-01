// Shared Neon database client for the serverless API routes.
// Uses the Neon serverless (HTTP) driver, which is the right choice for
// Vercel/serverless functions — no pooling or long-lived sockets needed.
//
// The connection string is read from the environment that `neon deploy` /
// the Neon–Vercel integration provide. We accept the common variable names.
import { neon } from '@neondatabase/serverless'

const connectionString =
  process.env.DATABASE_URL ||
  process.env.POSTGRES_URL ||
  process.env.POSTGRES_PRISMA_URL ||
  process.env.DATABASE_URL_UNPOOLED ||
  ''

export const hasDb = Boolean(connectionString)

// `sql` is a tagged-template query function: await sql`select * from people`
export const sql = hasDb ? neon(connectionString) : null
