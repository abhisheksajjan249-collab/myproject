import { sql, hasDb } from './_db.js'
import { requireAuth, ensureSchema, readBody } from './_auth.js'
import { createNotifications, announcementNotification } from './_notify.js'

function toAnn(r) {
  return {
    id: r.id,
    title: r.title,
    body: r.body,
    tone: r.tone,
    author: r.author,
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
      const rows =
        await sql`select * from announcements order by created_at desc`
      res.status(200).json(rows.map(toAnn))
      return
    }

    if (!isStaff) {
      res.status(403).json({ error: 'HR access required.' })
      return
    }

    if (req.method === 'POST') {
      const b = readBody(req)
      if (!b.title || !b.body) {
        res.status(400).json({ error: 'title and body are required.' })
        return
      }
      const id = 'A-' + Date.now()
      const rows =
        await sql`insert into announcements (id, title, body, tone, author)
        values (${id}, ${b.title}, ${b.body}, ${b.tone || 'info'}, ${auth.name || 'HR'})
        returning *`
      // Notify every employee/intern about the new announcement (best-effort).
      try {
        const ppl = await sql`select id from people`
        await createNotifications(
          sql,
          ppl.map((r) => r.id),
          announcementNotification({ title: b.title }),
        )
      } catch {
        /* best-effort */
      }
      res.status(201).json(toAnn(rows[0]))
      return
    }

    if (req.method === 'DELETE') {
      const id = req.query?.id
      if (!id) {
        res.status(400).json({ error: 'id is required' })
        return
      }
      await sql`delete from announcements where id = ${id}`
      res.status(200).json({ ok: true })
      return
    }

    res.status(405).json({ error: 'Method not allowed' })
  } catch (e) {
    res.status(500).json({ error: String(e?.message || e) })
  }
}
