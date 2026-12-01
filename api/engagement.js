// HR Engagement dashboard aggregate (HR / super-admin only).
// Composes celebrations, probation/internship tracking, recent registrations,
// who's-on-leave, and feedback/task summaries — all from real DB rows via the
// pure helpers in _engagement.js.
import { sql, hasDb } from './_db.js'
import { requireAuth, ensureSchema, toISODate } from './_auth.js'
import { upcomingCelebrations, probationTracking } from './_engagement.js'
// These three are routed through this one function (via ?resource=...) to stay
// under Vercel's Hobby serverless-function limit. Each keeps its own auth.
import feedbackHandler from './_feedback.js'
import recognitionsHandler from './_recognitions.js'
import tasksHandler from './_tasks.js'

function toPerson(r) {
  return {
    id: r.id,
    role: r.role,
    firstName: r.first_name,
    lastName: r.last_name,
    department: r.department,
    position: r.position,
    status: r.status,
    startDate: toISODate(r.start_date),
    birthDate: toISODate(r.birth_date),
    durationMonths: r.duration_months ?? undefined,
    createdAt: r.created_at,
  }
}

function localToday() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`
}

export default async function handler(req, res) {
  // Sub-resource routing (feedback / recognitions / tasks). Each delegate runs
  // its own auth + validation, so employee-allowed routes keep working.
  const resource = req.query?.resource
  if (resource === 'feedback') return feedbackHandler(req, res)
  if (resource === 'recognitions') return recognitionsHandler(req, res)
  if (resource === 'tasks') return tasksHandler(req, res)

  // Default: the HR engagement aggregate (GET, HR/super-admin only).
  if (!hasDb) {
    res.status(503).json({ error: 'Database not configured.' })
    return
  }
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }
  const auth = requireAuth(req, ['hr', 'super_admin'])
  if (!auth) {
    res.status(403).json({ error: 'HR access required.' })
    return
  }
  try {
    await ensureSchema()
    const today = localToday()
    const windowDays = Math.min(
      90,
      Math.max(7, parseInt(req.query?.window, 10) || 30),
    )

    const [peopleRows, leaveRows, fbRows, taskRows] = await Promise.all([
      sql`select * from people`,
      sql`select person_id, status, from_date, to_date from leaves where status = 'approved'`,
      sql`select status from feedback`,
      sql`select status, priority, due_date from hr_tasks`,
    ])
    const people = peopleRows.map(toPerson)

    const onLeaveToday = leaveRows.filter((l) => {
      const from = toISODate(l.from_date)
      const to = toISODate(l.to_date)
      return from <= today && today <= to
    }).length

    const recentRegistrations = [...people]
      .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
      .slice(0, 5)
      .map((p) => ({
        id: p.id,
        name: `${p.firstName} ${p.lastName}`,
        role: p.role,
        department: p.department,
        createdAt: p.createdAt,
      }))

    const feedbackSummary = {
      total: fbRows.length,
      new: fbRows.filter((f) => f.status === 'new').length,
      reviewing: fbRows.filter((f) => f.status === 'reviewing').length,
      resolved: fbRows.filter((f) => f.status === 'resolved').length,
    }
    const tasksSummary = {
      total: taskRows.length,
      pending: taskRows.filter((t) => t.status === 'pending').length,
      completed: taskRows.filter((t) => t.status === 'completed').length,
      overdue: taskRows.filter(
        (t) =>
          t.status === 'pending' && t.due_date && toISODate(t.due_date) < today,
      ).length,
    }

    res.status(200).json({
      today,
      windowDays,
      celebrations: upcomingCelebrations(people, today, windowDays),
      tracking: probationTracking(people, today, { windowDays }),
      recentRegistrations,
      onLeaveToday,
      feedbackSummary,
      tasksSummary,
      generatedAt: new Date().toISOString(),
    })
  } catch (e) {
    res.status(500).json({ error: String(e?.message || e) })
  }
}
