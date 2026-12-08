// Employee recognition & appreciation. HR creates; employees can view their
// own (and the public feed is readable by all signed-in users). Employees can
// never create, edit or delete recognition — it is HR-issued.
import { sql, hasDb } from './_db.js'
import { requireAuth, ensureSchema, readBody } from './_auth.js'
import { RECOGNITION_CATEGORIES, pickCategory } from './_engagement.js'
import { createNotifications, recognitionNotification } from './_notify.js'

function toRecognition(r) {
  return {
    id: r.id,
    personId: r.person_id,
    category: r.category,
    message: r.message,
    givenBy: r.given_by,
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
      // ?mine=1 (or an employee) → only the signed-in person's recognitions.
      const mineOnly = !isStaff || req.query?.mine === '1'
      const rows = mineOnly
        ? await sql`select * from recognitions where person_id = ${auth.sub} order by created_at desc`
        : await sql`select * from recognitions order by created_at desc`
      res.status(200).json(rows.map(toRecognition))
      return
    }

    if (!isStaff) {
      res.status(403).json({ error: 'HR access required.' })
      return
    }

    if (req.method === 'POST') {
      const b = readBody(req)
      const message = typeof b.message === 'string' ? b.message.trim() : ''
      if (!b.personId || !message) {
        res.status(400).json({ error: 'personId and message are required.' })
        return
      }
      const category = pickCategory(
        b.category,
        RECOGNITION_CATEGORIES,
        'contribution',
      )
      const id = 'R-' + Date.now()
      const rows = await sql`insert into recognitions
        (id, person_id, category, message, given_by)
        values (${id}, ${b.personId}, ${category}, ${message.slice(0, 1000)}, ${auth.name || 'HR'})
        returning *`
      const rec = toRecognition(rows[0])
      try {
        await createNotifications(
          sql,
          [rec.personId],
          recognitionNotification(rec),
        )
      } catch {
        /* best-effort */
      }
      res.status(201).json(rec)
      return
    }

    if (req.method === 'DELETE') {
      const id = req.query?.id
      if (!id) {
        res.status(400).json({ error: 'id is required' })
        return
      }
      await sql`delete from recognitions where id = ${id}`
      res.status(200).json({ ok: true })
      return
    }

    res.status(405).json({ error: 'Method not allowed' })
  } catch (e) {
    res.status(500).json({ error: String(e?.message || e) })
  }
}
