import { sql, hasDb } from '../_db.js'
import {
  ensureSchema,
  ensureSuperAdmin,
  verifyPassword,
  signToken,
  readBody,
} from '../_auth.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }
  if (!hasDb) {
    res.status(503).json({ error: 'Database not configured (DATABASE_URL missing).' })
    return
  }
  try {
    await ensureSchema()
    await ensureSuperAdmin()
    const { username = '', password = '' } = readBody(req)
    const uname = String(username).trim()

    // 1) staff accounts (super_admin / hr)
    const u = (
      await sql`select * from users where lower(username) = lower(${uname}) limit 1`
    )[0]
    if (u && verifyPassword(password, u.password_hash)) {
      res.status(200).json({
        token: signToken({ sub: u.id, role: u.role, name: u.name }),
        user: { id: u.id, role: u.role, name: u.name, username: u.username },
      })
      return
    }

    // 2) employees / interns
    const p = (
      await sql`select * from people
        where lower(username) = lower(${uname}) or lower(email) = lower(${uname})
        limit 1`
    )[0]
    if (p && verifyPassword(password, p.password_hash)) {
      const name = `${p.first_name} ${p.last_name}`
      res.status(200).json({
        token: signToken({ sub: p.id, role: 'employee', name }),
        user: { id: p.id, role: 'employee', name, username: p.username },
      })
      return
    }

    res.status(401).json({ error: 'Invalid username or password.' })
  } catch (e) {
    res.status(500).json({ error: String(e?.message || e) })
  }
}
