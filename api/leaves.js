import { sql, hasDb } from './_db.js'
import { requireAuth, ensureSchema, readBody, toISODate } from './_auth.js'
import { visibleLeavesForEmployee } from './_leavevis.js'
import {
  createNotifications,
  leaveDecisionNotification,
  leaveRequestNotification,
} from './_notify.js'

function toLeave(r) {
  return {
    id: r.id,
    personId: r.person_id,
    type: r.type,
    from: toISODate(r.from_date),
    to: toISODate(r.to_date),
    reason: r.reason,
    status: r.status,
    dayPortion: r.day_portion || 'full',
    createdBy: r.created_by,
    createdAt: r.created_at,
  }
}

const DAY_PORTIONS = ['full', 'first_half', 'second_half']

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
      // Half-day only applies to single-day leaves.
      let dayPortion = DAY_PORTIONS.includes(b.dayPortion)
        ? b.dayPortion
        : 'full'
      if (b.from !== b.to) dayPortion = 'full'
      const id = 'L-' + Date.now()
      const rows = await sql`insert into leaves
        (id, person_id, type, from_date, to_date, reason, status, created_by, day_portion)
        values (${id}, ${personId}, ${b.type || 'casual'}, ${b.from}, ${b.to},
        ${b.reason || ''}, ${status}, ${isStaff ? 'hr' : 'employee'}, ${dayPortion}) returning *`
      const leave = toLeave(rows[0])
      // When an employee files a pending request, notify every HR/super-admin.
      if (!isStaff) {
        try {
          const [hr, who] = await Promise.all([
            sql`select id from users where role in ('hr','super_admin')`,
            sql`select first_name, last_name from people where id = ${personId}`,
          ])
          const name = who[0]
            ? `${who[0].first_name} ${who[0].last_name}`
            : personId
          await createNotifications(
            sql,
            hr.map((r) => r.id),
            leaveRequestNotification({
              personName: name,
              type: leave.type,
              from: leave.from,
              to: leave.to,
            }),
          )
        } catch {
          /* notifications are best-effort */
        }
      }
      res.status(201).json(leave)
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
      const leave = rows[0] ? toLeave(rows[0]) : null
      // Notify the employee when their leave is approved or rejected.
      if (
        leave &&
        (leave.status === 'approved' || leave.status === 'rejected')
      ) {
        try {
          await createNotifications(
            sql,
            [leave.personId],
            leaveDecisionNotification(leave),
          )
        } catch {
          /* best-effort */
        }
      }
      res.status(200).json(leave)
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
