import { sql, hasDb } from './_db.js'
import { requireAuth, ensureSchema, readBody, toISODate } from './_auth.js'
import { visibleLeavesForEmployee } from './_leavevis.js'

function toLeave(r) {
  return {
    id: r.id,
    personId: r.person_id,
    type: r.type,
    from: toISODate(r.from_date),
    to: toISODate(r.to_date),
    reason: r.reason,
    status: r.status,
    createdBy: r.created_by,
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
      const rows = await sql`select * from leaves order by from_date desc`
      const all = rows.map(toLeave)
      // HR/super-admin see everything; employees get their own records plus
      // only others' approved leaves (reason stripped) — see _leavevis.js.
      res
        .status(200)
        .json(isStaff ? all : visibleLeavesForEmployee(all, auth.sub))
      return
    }

    if (req.method === 'POST') {
      const b = readBody(req)
      // employees may only file leave for themselves, as pending
      const personId = isStaff ? b.personId : auth.sub
      const status = isStaff ? b.status || 'approved' : 'pending'
      if (!personId || !b.from || !b.to) {
        res.status(400).json({ error: 'personId, from and to are required.' })
        return
      }
      const id = 'L-' + Date.now()
      const rows = await sql`insert into leaves
        (id, person_id, type, from_date, to_date, reason, status, created_by)
        values (${id}, ${personId}, ${b.type || 'casual'}, ${b.from}, ${b.to},
        ${b.reason || ''}, ${status}, ${isStaff ? 'hr' : 'employee'}) returning *`
      res.status(201).json(toLeave(rows[0]))
      return
    }

    if (req.method === 'PATCH') {
      if (!isStaff) {
        res.status(403).json({ error: 'HR access required.' })
        return
      }
      const id = req.query?.id
      const b = readBody(req)
      if (!id || !b.status) {
        res.status(400).json({ error: 'id and status are required.' })
        return
      }
      const rows =
        await sql`update leaves set status = ${b.status} where id = ${id} returning *`
      res.status(200).json(rows[0] ? toLeave(rows[0]) : null)
      return
    }

    if (req.method === 'DELETE') {
      if (!isStaff) {
        res.status(403).json({ error: 'HR access required.' })
        return
      }
      const id = req.query?.id
      if (!id) {
        res.status(400).json({ error: 'id is required' })
        return
      }
      await sql`delete from leaves where id = ${id}`
      res.status(200).json({ ok: true })
      return
    }

    res.status(405).json({ error: 'Method not allowed' })
  } catch (e) {
    res.status(500).json({ error: String(e?.message || e) })
  }
}
