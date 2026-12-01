// Natural-language employee search.
//
// POST /api/search  { query: string }
//
// Restricted to HR / super-admin (employees get 403). The free-text question is
// turned into a small set of VALIDATED filters — by the AI when available, or a
// deterministic heuristic otherwise — and then run as a single PARAMETERIZED
// query that only selects non-sensitive columns. AI output can never become SQL
// and can never widen the column set, so there is no injection or data-leak
// path even if the model is prompted adversarially.
import { sql, hasDb } from './_db.js'
import { requireAuth, ensureSchema, readBody, toISODate } from './_auth.js'
import { callOpenRouter, rateLimit, aiConfigured } from './_ai.js'
import {
  validateFilters,
  heuristicParse,
  applyFilters,
  buildSearchPrompt,
  parseFilterJSON,
} from './_search.js'

function toResult(r) {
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
    startDate: toISODate(r.start_date),
    avatarColor: r.avatar_color,
    createdAt: r.created_at,
  }
}

export default async function handler(req, res) {
  if (!hasDb) {
    res.status(503).json({ error: 'Database not configured.' })
    return
  }
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }
  const auth = requireAuth(req, ['hr', 'super_admin'])
  if (!auth) {
    res.status(403).json({ error: 'HR access required.' })
    return
  }

  const body = readBody(req)
  const query = typeof body.query === 'string' ? body.query.trim() : ''
  if (!query) {
    res.status(400).json({ error: 'A search question is required.' })
    return
  }
  if (query.length > 400) {
    res
      .status(400)
      .json({ error: 'Search question is too long (max 400 chars).' })
    return
  }

  try {
    await ensureSchema()

    // 1) Interpret the question → filters. Prefer AI, fall back to heuristic.
    let filters = {}
    let source = 'heuristic'
    const rl = rateLimit(`search:${auth.sub}`, { limit: 40, windowMs: 60_000 })
    if (aiConfigured() && rl.ok) {
      try {
        const reply = await callOpenRouter(buildSearchPrompt(query), {
          temperature: 0,
          timeoutMs: 15_000,
        })
        filters = validateFilters(parseFilterJSON(reply))
        source = 'ai'
      } catch {
        filters = {}
      }
    }
    // If AI produced nothing usable, or isn't configured, use the heuristic.
    if (Object.keys(filters).length === 0) {
      filters = heuristicParse(query)
      source = 'heuristic'
    }

    // 2) Read people with a static, safe query (only non-sensitive columns),
    //    then apply the validated filters in JS. No user input touches SQL.
    const rows = await sql`select id, role, first_name, last_name, email, phone,
      department, position, location, status, start_date, avatar_color, created_at
      from people order by created_at desc`
    const all = rows.map(toResult)
    const results = applyFilters(all, filters).slice(0, 200)

    res
      .status(200)
      .json({ query, source, filters, count: results.length, results })
  } catch (e) {
    res.status(500).json({ error: String(e?.message || e) })
  }
}
