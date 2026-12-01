// /api/people — first service wired to Neon Postgres.
//   GET  -> list all people
//   POST -> create a person
import { sql, hasDb } from './_db.js'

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
    startDate: r.start_date,
    avatarColor: r.avatar_color,
    username: r.username,
    password: r.password,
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
    res.status(503).json({ error: 'Database not configured (DATABASE_URL missing).' })
    return
  }
  try {
    if (req.method === 'GET') {
      const rows = await sql`select * from people order by created_at desc`
      res.status(200).json(rows.map(toPerson))
      return
    }

    if (req.method === 'POST') {
      const b =
        typeof req.body === 'object' && req.body
          ? req.body
          : JSON.parse(req.body || '{}')
      const prefix = b.role === 'employee' ? 'E-' : 'I-'
      const id = b.id || `${prefix}${Date.now()}`
      const rows = await sql`
        insert into people (
          id, role, first_name, last_name, email, phone, department, position,
          location, status, start_date, avatar_color, username, password,
          employment_type, salary, manager, mentor, duration_months, stipend, university
        ) values (
          ${id}, ${b.role}, ${b.firstName}, ${b.lastName}, ${b.email},
          ${b.phone || ''}, ${b.department || ''}, ${b.position || ''},
          ${b.location || ''}, ${b.status || 'onboarding'}, ${b.startDate || null},
          ${b.avatarColor || 'from-brand-600 to-accent-400'}, ${b.username || b.email},
          ${b.password || null}, ${b.employmentType || null}, ${b.salary ?? null},
          ${b.manager || null}, ${b.mentor || null}, ${b.durationMonths ?? null},
          ${b.stipend ?? null}, ${b.university || null}
        )
        returning *`
      res.status(201).json(toPerson(rows[0]))
      return
    }

    res.status(405).json({ error: 'Method not allowed' })
  } catch (e) {
    res.status(500).json({ error: String(e?.message || e) })
  }
}
