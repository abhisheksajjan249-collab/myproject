// Pure, DB-free helpers for natural-language employee search.
//
// The flow is: free-text question  →  structured filters (via AI OR the
// heuristic fallback below)  →  validateFilters()  →  buildPeopleQuery().
// The AI never produces SQL. It can only ever influence a small, validated set
// of filters, and the query is always parameterized, so there is no injection
// surface and no way to read columns we don't explicitly select.

export const DEPARTMENTS = [
  'Engineering',
  'AI Research',
  'Product',
  'Design',
  'Marketing',
  'Human Resources',
  'Operations',
  'Sales',
]
export const ROLES = ['employee', 'intern']
export const STATUSES = ['active', 'onboarding', 'on_leave', 'completed']

// Columns that are safe to return. password_hash / username are deliberately
// excluded so credentials never leave the server through search.
export const SAFE_COLUMNS = [
  'id',
  'role',
  'first_name',
  'last_name',
  'email',
  'phone',
  'department',
  'position',
  'location',
  'status',
  'start_date',
  'avatar_color',
  'created_at',
]

const MONTHS = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
]

/**
 * Keep only known filter keys with valid values. Anything unexpected (or a
 * value outside the allow-lists) is dropped silently.
 */
export function validateFilters(raw) {
  const f = {}
  if (!raw || typeof raw !== 'object') return f

  if (ROLES.includes(raw.role)) f.role = raw.role
  if (STATUSES.includes(raw.status)) f.status = raw.status

  if (typeof raw.department === 'string') {
    const dept = DEPARTMENTS.find(
      (d) => d.toLowerCase() === raw.department.trim().toLowerCase(),
    )
    if (dept) f.department = dept
  }

  for (const key of ['location', 'position', 'name']) {
    if (typeof raw[key] === 'string' && raw[key].trim()) {
      f[key] = raw[key].trim().slice(0, 80)
    }
  }

  if (
    typeof raw.joinedMonth === 'string' &&
    /^\d{4}-\d{2}$/.test(raw.joinedMonth)
  ) {
    f.joinedMonth = raw.joinedMonth
  }

  return f
}

/**
 * Best-effort deterministic parser used when AI is unavailable (or as a safety
 * net). It only ever sets known filters, so its output is always safe.
 */
export function heuristicParse(query) {
  const s = String(query || '').toLowerCase()
  const f = {}

  // department
  for (const d of DEPARTMENTS) {
    if (s.includes(d.toLowerCase())) f.department = d
  }

  // role
  if (/\binterns?\b/.test(s)) f.role = 'intern'
  else if (/\bemployees?\b/.test(s)) f.role = 'employee'

  // status
  if (/\bon[-\s]?leave\b/.test(s)) f.status = 'on_leave'
  else if (/\bonboarding\b/.test(s)) f.status = 'onboarding'
  else if (/\bcompleted\b/.test(s)) f.status = 'completed'
  else if (/\bactive\b/.test(s)) f.status = 'active'

  // designation / position:  "designation is X", "position X", "title X"
  const pos = s.match(
    /(?:designation|position|title|role of)\s+(?:is\s+|as\s+)?([a-z0-9 .+/-]+?)(?:\s+in\b|\s+at\b|[.,?]|$)/,
  )
  if (pos && pos[1].trim()) f.position = pos[1].trim()

  // explicit name:  "named X", "called X", "name is X"
  const nm = s.match(
    /(?:named|called|name is)\s+([a-z .'-]+?)(?:\s+in\b|[.,?]|$)/,
  )
  if (nm && nm[1].trim()) f.name = nm[1].trim()

  // joining month:  "<month> <year>"
  const mo = s.match(
    /\b(january|february|march|april|may|june|july|august|september|october|november|december)\s+(\d{4})\b/,
  )
  if (mo) {
    f.joinedMonth = `${mo[2]}-${String(MONTHS.indexOf(mo[1]) + 1).padStart(2, '0')}`
  }

  // location:  "in <place>" at the end, when it isn't a known department
  const loc = s.match(/\bin\s+([a-z .,'-]+)$/)
  if (loc && !f.department) {
    const cand = loc[1].trim()
    const isDept = DEPARTMENTS.some((d) => d.toLowerCase() === cand)
    if (!isDept && cand.length > 1) f.location = cand
  }

  return validateFilters(f)
}

/**
 * Apply validated filters to an already-fetched list of people (mapped,
 * camelCase objects). We filter in JS rather than building dynamic SQL: the
 * rows are read with a static, safe tagged-template query, so no user input
 * ever touches SQL — zero injection surface, and it works on every driver
 * version (older @neondatabase/serverless has no `sql.query`).
 */
export function applyFilters(people, filters) {
  const f = filters || {}
  const name = f.name ? f.name.toLowerCase() : ''
  const location = f.location ? f.location.toLowerCase() : ''
  const position = f.position ? f.position.toLowerCase() : ''

  return (people || []).filter((p) => {
    if (f.role && p.role !== f.role) return false
    if (f.department && (p.department || '') !== f.department) return false
    if (f.status && (p.status || '') !== f.status) return false
    if (
      location &&
      !String(p.location || '')
        .toLowerCase()
        .includes(location)
    )
      return false
    if (
      position &&
      !String(p.position || '')
        .toLowerCase()
        .includes(position)
    )
      return false
    if (
      name &&
      !`${p.firstName || ''} ${p.lastName || ''}`.toLowerCase().includes(name)
    )
      return false
    if (
      f.joinedMonth &&
      String(p.startDate || '').slice(0, 7) !== f.joinedMonth
    )
      return false
    return true
  })
}

/** System/user messages that coax the model into emitting ONLY filter JSON. */
export function buildSearchPrompt(query) {
  const schema = {
    role: `one of ${JSON.stringify(ROLES)} or omit`,
    department: `one of ${JSON.stringify(DEPARTMENTS)} or omit`,
    status: `one of ${JSON.stringify(STATUSES)} or omit`,
    location: 'free text city/place or omit',
    position: 'free text job title or omit',
    name: 'free text person name or omit',
    joinedMonth: 'YYYY-MM (joining month) or omit',
  }
  return [
    {
      role: 'system',
      content:
        'You translate an HR search question into a JSON filter object. ' +
        'Output ONLY minified JSON, no prose, no code fences. Include a key ' +
        'ONLY when the question clearly implies it. Never invent values. ' +
        'Allowed schema: ' +
        JSON.stringify(schema),
    },
    { role: 'user', content: String(query).slice(0, 400) },
  ]
}

/** Parse the model's reply into a filters object (tolerates code fences). */
export function parseFilterJSON(text) {
  if (!text) return {}
  const cleaned = String(text)
    .replace(/```json/gi, '')
    .replace(/```/g, '')
    .trim()
  const start = cleaned.indexOf('{')
  const end = cleaned.lastIndexOf('}')
  if (start < 0 || end < 0 || end < start) return {}
  try {
    return JSON.parse(cleaned.slice(start, end + 1))
  } catch {
    return {}
  }
}
