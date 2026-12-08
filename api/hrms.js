// Single dispatcher for the newer enterprise HR modules, routed by
// ?resource=... so the project stays within Vercel's serverless-function limit.
// Each resource enforces its own authorization. Current resources:
//   • leave-balances  — GET (own / HR any), POST entitlement (HR)
//   • holidays        — GET (all), POST/DELETE (HR)
import { sql, hasDb } from './_db.js'
import { requireAuth, ensureSchema, readBody, toISODate } from './_auth.js'
import { computeBalances } from './_leavebalance.js'

function currentYear() {
  return new Date().getFullYear()
}

// ── leave-balances ──────────────────────────────────────────────────────────
async function leaveBalances(req, res, auth) {
  const isStaff = auth.role === 'hr' || auth.role === 'super_admin'

  if (req.method === 'GET') {
    // Employees can only read their own balance; HR may pass any personId.
    const personId = isStaff ? req.query?.personId || auth.sub : auth.sub
    const year = parseInt(req.query?.year, 10) || currentYear()
    const [leaveRows, balanceRows] = await Promise.all([
      sql`select type, from_date, to_date, status from leaves where person_id = ${personId}`,
      sql`select type, entitled from leave_balances where person_id = ${personId} and year = ${year}`,
    ])
    const leaves = leaveRows.map((r) => ({
      type: r.type,
      from: toISODate(r.from_date),
      to: toISODate(r.to_date),
      status: r.status,
    }))
    const entitlements = {}
    for (const b of balanceRows) entitlements[b.type] = b.entitled
    res.status(200).json({
      personId,
      year,
      balances: computeBalances(leaves, year, entitlements),
    })
    return
  }

  // Setting an entitlement is HR-only.
  if (req.method === 'POST') {
    if (!isStaff) {
      res.status(403).json({ error: 'HR access required.' })
      return
    }
    const b = readBody(req)
    const year = parseInt(b.year, 10) || currentYear()
    const entitled = parseInt(b.entitled, 10)
    if (!b.personId || !b.type || !Number.isFinite(entitled) || entitled < 0) {
      res.status(400).json({
        error: 'personId, type and a non-negative entitled are required.',
      })
      return
    }
    const id = `LB-${b.personId}-${year}-${b.type}`
    await sql`insert into leave_balances (id, person_id, year, type, entitled)
      values (${id}, ${b.personId}, ${year}, ${b.type}, ${entitled})
      on conflict (person_id, year, type) do update set entitled = ${entitled}`
    res.status(200).json({ ok: true })
    return
  }

  res.status(405).json({ error: 'Method not allowed' })
}

// ── holidays ────────────────────────────────────────────────────────────────
function toHoliday(r) {
  return { id: r.id, date: toISODate(r.holiday_date), name: r.name }
}

async function holidays(req, res, auth) {
  const isStaff = auth.role === 'hr' || auth.role === 'super_admin'

  if (req.method === 'GET') {
    const year = parseInt(req.query?.year, 10)
    const rows = year
      ? await sql`select * from holidays
          where extract(year from holiday_date) = ${year} order by holiday_date asc`
      : await sql`select * from holidays order by holiday_date asc`
    res.status(200).json(rows.map(toHoliday))
    return
  }

  if (!isStaff) {
    res.status(403).json({ error: 'HR access required.' })
    return
  }

  if (req.method === 'POST') {
    const b = readBody(req)
    if (!b.date || !b.name) {
      res.status(400).json({ error: 'date and name are required.' })
      return
    }
    const id = 'H-' + Date.now()
    const rows = await sql`insert into holidays (id, holiday_date, name)
      values (${id}, ${b.date}, ${String(b.name).slice(0, 120)}) returning *`
    res.status(201).json(toHoliday(rows[0]))
    return
  }

  if (req.method === 'DELETE') {
    const id = req.query?.id
    if (!id) {
      res.status(400).json({ error: 'id is required' })
      return
    }
    await sql`delete from holidays where id = ${id}`
    res.status(200).json({ ok: true })
    return
  }

  res.status(405).json({ error: 'Method not allowed' })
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
  try {
    await ensureSchema()
    const resource = req.query?.resource
    if (resource === 'leave-balances')
      return await leaveBalances(req, res, auth)
    if (resource === 'holidays') return await holidays(req, res, auth)
    res.status(404).json({ error: 'Unknown resource' })
  } catch (e) {
    res.status(500).json({ error: String(e?.message || e) })
  }
}
