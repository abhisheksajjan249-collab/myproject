// HR task & reminder manager. HR / super-admin only for every method.
// Completing a task NEVER mutates any employee record — it only flips the
// task's own status.
import { sql, hasDb } from './_db.js'
import { requireAuth, ensureSchema, readBody, toISODate } from './_auth.js'
import { TASK_PRIORITIES, TASK_STATUSES, pickCategory } from './_engagement.js'

function toTask(r) {
  return {
    id: r.id,
    title: r.title,
    description: r.description || '',
    assignee: r.assignee || '',
    relatedPersonId: r.related_person_id || undefined,
    dueDate: toISODate(r.due_date),
    priority: r.priority,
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
  const auth = requireAuth(req, ['hr', 'super_admin'])
  if (!auth) {
    res.status(403).json({ error: 'HR access required.' })
    return
  }
  try {
    await ensureSchema()

    if (req.method === 'GET') {
      const rows = await sql`select * from hr_tasks
        order by status asc, due_date asc nulls last, created_at desc`
      res.status(200).json(rows.map(toTask))
      return
    }

    if (req.method === 'POST') {
      const b = readBody(req)
      const title = typeof b.title === 'string' ? b.title.trim() : ''
      if (!title) {
        res.status(400).json({ error: 'Task title is required.' })
        return
      }
      const priority = pickCategory(b.priority, TASK_PRIORITIES, 'medium')
      const id = 'T-' + Date.now()
      const rows = await sql`insert into hr_tasks
        (id, title, description, assignee, related_person_id, due_date, priority, status, created_by)
        values (${id}, ${title.slice(0, 200)}, ${(b.description || '').slice(0, 2000)},
        ${(b.assignee || '').slice(0, 120)}, ${b.relatedPersonId || null}, ${b.dueDate || null},
        ${priority}, 'pending', ${auth.name || ''}) returning *`
      res.status(201).json(toTask(rows[0]))
      return
    }

    if (req.method === 'PATCH') {
      const id = req.query?.id
      const b = readBody(req)
      if (!id) {
        res.status(400).json({ error: 'id is required' })
        return
      }
      if (b.status && TASK_STATUSES.includes(b.status))
        await sql`update hr_tasks set status = ${b.status} where id = ${id}`
      if (b.priority && TASK_PRIORITIES.includes(b.priority))
        await sql`update hr_tasks set priority = ${b.priority} where id = ${id}`
      if (typeof b.title === 'string' && b.title.trim())
        await sql`update hr_tasks set title = ${b.title.trim().slice(0, 200)} where id = ${id}`
      if (typeof b.description === 'string')
        await sql`update hr_tasks set description = ${b.description.slice(0, 2000)} where id = ${id}`
      if (typeof b.assignee === 'string')
        await sql`update hr_tasks set assignee = ${b.assignee.slice(0, 120)} where id = ${id}`
      if (b.dueDate !== undefined)
        await sql`update hr_tasks set due_date = ${b.dueDate || null} where id = ${id}`
      const rows = await sql`select * from hr_tasks where id = ${id}`
      res.status(200).json(rows[0] ? toTask(rows[0]) : null)
      return
    }

    if (req.method === 'DELETE') {
      const id = req.query?.id
      if (!id) {
        res.status(400).json({ error: 'id is required' })
        return
      }
      await sql`delete from hr_tasks where id = ${id}`
      res.status(200).json({ ok: true })
      return
    }

    res.status(405).json({ error: 'Method not allowed' })
  } catch (e) {
    res.status(500).json({ error: String(e?.message || e) })
  }
}
