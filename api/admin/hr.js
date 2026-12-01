// Super-admin only: list and create HR accounts.
import { sql, hasDb } from '../_db.js'
import { requireAuth, ensureSchema, hashPassword, readBody } from '../_auth.js'

export default async function handler(req, res) {
  if (!hasDb) {
    res.status(503).json({ error: 'Database not configured.' })
    return
  }
  const admin = requireAuth(req, ['super_admin'])
  if (!admin) {
    res.status(403).json({ error: 'Super admin access required.' })
    return
  }
  try {
    await ensureSchema()

    if (req.method === 'GET') {
      const rows = await sql`select id, username, name, created_at
        from users where role = 'hr' order by created_at desc`
      res.status(200).json(rows)
      return
    }

    if (req.method === 'POST') {
      const { username = '', name = '', password = '' } = readBody(req)
      const uname = String(username).trim()
      if (!uname || String(password).length < 4) {
        res.status(400).json({ error: 'Username and a password (min 4 chars) are required.' })
        return
      }
      const exists = (
        await sql`select id from users where lower(username) = lower(${uname})`
      )[0]
      if (exists) {
        res.status(409).json({ error: 'That username is already taken.' })
        return
      }
      const id = 'HRU-' + Date.now()
      await sql`insert into users (id, username, password_hash, role, name)
        values (${id}, ${uname}, ${hashPassword(password)}, 'hr', ${String(name).trim() || uname})`
      res.status(201).json({ id, username: uname, name: String(name).trim() || uname })
      return
    }

    if (req.method === 'DELETE') {
      const id = req.query?.id
      if (!id) {
        res.status(400).json({ error: 'id is required' })
        return
      }
      await sql`delete from users where id = ${id} and role = 'hr'`
      res.status(200).json({ ok: true })
      return
    }

    res.status(405).json({ error: 'Method not allowed' })
  } catch (e) {
    res.status(500).json({ error: String(e?.message || e) })
  }
}
