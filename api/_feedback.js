// Employee feedback & suggestions. Any signed-in user can submit; HR triages.
//
// Anonymity is real: when `anonymous` is set we store NO author id or name, so
// there is nothing in the row (or the API response) that can identify the
// submitter. HR sees "Anonymous" and cannot recover the identity.
import { sql, hasDb } from './_db.js'
import { requireAuth, ensureSchema, readBody } from './_auth.js'
import { FEEDBACK_CATEGORIES, pickCategory } from './_engagement.js'

const STATUSES = ['new', 'reviewing', 'resolved']

function toFeedback(r) {
  return {
    id: r.id,
    anonymous: r.anonymous,
    // author_id is NULL for anonymous rows, so nothing to leak.
    authorId: r.anonymous ? undefined : r.author_id || undefined,
    authorName: r.anonymous ? 'Anonymous' : r.author_name || 'Unknown',
    category: r.category,
    message: r.message,
    status: r.status,
    hrResponse: r.hr_response || '',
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

    // Anyone signed in may submit feedback.
    if (req.method === 'POST') {
      const b = readBody(req)
      const message = typeof b.message === 'string' ? b.message.trim() : ''
      if (!message) {
        res.status(400).json({ error: 'Feedback message is required.' })
        return
      }
      if (message.length > 2000) {
        res
          .status(400)
          .json({ error: 'Feedback is too long (max 2000 chars).' })
        return
      }
      const anonymous = Boolean(b.anonymous)
      const category = pickCategory(b.category, FEEDBACK_CATEGORIES, 'general')
      const id = 'F-' + Date.now()
      const rows = await sql`insert into feedback
        (id, author_id, author_name, anonymous, category, message, status)
        values (${id}, ${anonymous ? null : auth.sub}, ${anonymous ? null : auth.name || ''},
        ${anonymous}, ${category}, ${message}, 'new') returning *`
      res.status(201).json(toFeedback(rows[0]))
      return
    }

    // Reading: HR sees everything; an employee sees only their OWN non-anonymous
    // submissions (anonymous rows have no author_id, so they can't be listed
    // back to anyone — anonymity is preserved).
    if (req.method === 'GET') {
      const rows = isStaff
        ? await sql`select * from feedback order by created_at desc`
        : await sql`select * from feedback where author_id = ${auth.sub} and anonymous = false order by created_at desc`
      res.status(200).json(rows.map(toFeedback))
      return
    }

    // Triaging (status / responses) is HR-only.
    if (!isStaff) {
      res.status(403).json({ error: 'HR access required.' })
      return
    }

    if (req.method === 'PATCH') {
      const id = req.query?.id
      const b = readBody(req)
      if (!id) {
        res.status(400).json({ error: 'id is required' })
        return
      }
      if (b.status && STATUSES.includes(b.status)) {
        await sql`update feedback set status = ${b.status} where id = ${id}`
      }
      if (typeof b.hrResponse === 'string') {
        await sql`update feedback set hr_response = ${b.hrResponse.slice(0, 2000)} where id = ${id}`
      }
      const rows = await sql`select * from feedback where id = ${id}`
      res.status(200).json(rows[0] ? toFeedback(rows[0]) : null)
      return
    }

    res.status(405).json({ error: 'Method not allowed' })
  } catch (e) {
    res.status(500).json({ error: String(e?.message || e) })
  }
}
