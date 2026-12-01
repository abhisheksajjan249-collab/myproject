// People (employees + interns). HR/super-admin manage; employees read self.
import { sql, hasDb } from './_db.js'
import {
  requireAuth,
  ensureSchema,
  hashPassword,
  randomColor,
  readBody,
} from './_auth.js'

// Never expose password_hash to the client.
function toPerson(r) {
  return {
    id: r.id,
    role: r.role,
    firstName: r.first_name,
    lastName: r.last_name,
    email: r.email,
    phone: r.phone,
    department: r.department,
    position: r.position,
    location: r.location,
    status: r.status,
    startDate: r.start_date ? String(r.start_date).slice(0, 10) : '',
    avatarColor: r.avatar_color,
    username: r.username,
    employmentType: r.employment_type || undefined,
    salary: r.salary ?? undefined,
    manager: r.manager || undefined,
    mentor: r.mentor || undefined,
    durationMonths: r.duration_months ?? undefined,
    stipend: r.stipend ?? undefined,
    university: r.university || undefined,
    createdAt: r.created_at,
  }
}

export default async function handler(req, res) {
  if (!hasDb) {
    res.status(503).json({ error: 'Database not configured.' })
    return
  }
  const auth = requireAuth(req)
  if (!auth) {
    res.status(401).json({ error: 'Unauthorized' })
    return
  }
  const isStaff = auth.role === 'hr' || auth.role === 'super_admin'
  try {
    await ensureSchema()

    if (req.method === 'GET') {
      const rows = isStaff
        ? await sql`select * from people order by created_at desc`
        : await sql`select * from people where id = ${auth.sub}`
      res.status(200).json(rows.map(toPerson))
      return
    }

    if (!isStaff) {
      res.status(403).json({ error: 'HR access required.' })
      return
    }

    if (req.method === 'POST') {
      const b = readBody(req)
      if (!b.firstName || !b.lastName || !b.email || !b.password) {
        res.status(400).json({ error: 'First name, last name, email and password are required.' })
        return
      }
      const prefix = b.role === 'employee' ? 'E-' : 'I-'
      const id = `${prefix}${Date.now()}`
      const rows = await sql`insert into people (
        id, role, first_name, last_name, email, phone, department, position, location,
        status, start_date, avatar_color, username, password_hash, employment_type,
        salary, manager, mentor, duration_months, stipend, university, created_by
      ) values (
        ${id}, ${b.role || 'employee'}, ${b.firstName}, ${b.lastName}, ${b.email},
        ${b.phone || ''}, ${b.department || ''}, ${b.position || ''}, ${b.location || ''},
        ${b.status || 'onboarding'}, ${b.startDate || null}, ${randomColor()},
        ${(b.username || b.email).trim()}, ${hashPassword(b.password)}, ${b.employmentType || null},
        ${b.salary ?? null}, ${b.manager || null}, ${b.mentor || null},
        ${b.durationMonths ?? null}, ${b.stipend ?? null}, ${b.university || null}, ${auth.sub}
      ) returning *`
      res.status(201).json(toPerson(rows[0]))
      return
    }

    if (req.method === 'PATCH') {
      const id = req.query?.id
      const b = readBody(req)
      if (!id) {
        res.status(400).json({ error: 'id is required' })
        return
      }
      if (b.status) await sql`update people set status = ${b.status} where id = ${id}`
      if (b.username) await sql`update people set username = ${String(b.username).trim()} where id = ${id}`
      if (b.password) await sql`update people set password_hash = ${hashPassword(b.password)} where id = ${id}`
      const rows = await sql`select * from people where id = ${id}`
      res.status(200).json(rows[0] ? toPerson(rows[0]) : null)
      return
    }

    if (req.method === 'DELETE') {
      const id = req.query?.id
      if (!id) {
        res.status(400).json({ error: 'id is required' })
        return
      }
      await sql`delete from people where id = ${id}`
      res.status(200).json({ ok: true })
      return
    }

    res.status(405).json({ error: 'Method not allowed' })
  } catch (e) {
    res.status(500).json({ error: String(e?.message || e) })
  }
}
