// Pure, DB-free helpers for celebrations, probation and internship tracking.
// Operate on mapped person objects (camelCase). No side effects → unit-testable
// and guaranteed to derive every date from real records, never invented.

function dateOnly(v) {
  return v ? String(v).slice(0, 10) : ''
}
function parseYMD(iso) {
  const s = dateOnly(iso)
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s)
  if (!m) return null
  return { y: +m[1], m: +m[2], d: +m[3] }
}
/** Whole days from today → target (both 'YYYY-MM-DD'); negative if past. */
export function daysUntil(todayISO, targetISO) {
  const a = Date.parse(dateOnly(todayISO) + 'T00:00:00Z')
  const b = Date.parse(dateOnly(targetISO) + 'T00:00:00Z')
  if (Number.isNaN(a) || Number.isNaN(b)) return null
  return Math.round((b - a) / 86_400_000)
}

/**
 * The next calendar occurrence (this year or next) of a month/day taken from
 * `sourceISO`, relative to `todayISO`. Returns the occurrence date, how many
 * days away it is, and how many years will have elapsed since the source.
 */
export function nextOccurrence(sourceISO, todayISO) {
  const src = parseYMD(sourceISO)
  const today = parseYMD(todayISO)
  if (!src || !today) return null
  // Handle Feb 29 by clamping to Feb 28 in non-leap years.
  const mkISO = (year) => {
    let day = src.d
    if (src.m === 2 && src.d === 29) {
      const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
      if (!leap) day = 28
    }
    return `${year}-${String(src.m).padStart(2, '0')}-${String(day).padStart(2, '0')}`
  }
  let occ = mkISO(today.y)
  if (daysUntil(todayISO, occ) < 0) occ = mkISO(today.y + 1)
  const occYear = +occ.slice(0, 4)
  return {
    date: occ,
    daysUntil: daysUntil(todayISO, occ),
    yearsSince: occYear - src.y,
  }
}

/**
 * Upcoming work anniversaries and birthdays within `windowDays`.
 * Birthdays only appear for people who have a `birthDate` on record.
 */
export function upcomingCelebrations(people, todayISO, windowDays = 30) {
  const out = []
  for (const p of people || []) {
    const name = `${p.firstName || ''} ${p.lastName || ''}`.trim()
    if (p.startDate) {
      const occ = nextOccurrence(p.startDate, todayISO)
      // yearsSince === 0 means they joined this calendar cycle; skip 0-year.
      if (occ && occ.daysUntil <= windowDays && occ.yearsSince >= 1) {
        out.push({
          type: 'anniversary',
          personId: p.id,
          name,
          role: p.role,
          department: p.department || '',
          date: occ.date,
          daysUntil: occ.daysUntil,
          years: occ.yearsSince,
        })
      }
    }
    if (p.birthDate) {
      const occ = nextOccurrence(p.birthDate, todayISO)
      if (occ && occ.daysUntil <= windowDays) {
        out.push({
          type: 'birthday',
          personId: p.id,
          name,
          role: p.role,
          department: p.department || '',
          date: occ.date,
          daysUntil: occ.daysUntil,
        })
      }
    }
  }
  return out.sort((a, b) => a.daysUntil - b.daysUntil)
}

function addMonthsISO(iso, months) {
  const d = parseYMD(iso)
  if (!d) return ''
  const base = new Date(Date.UTC(d.y, d.m - 1 + months, d.d))
  const y = base.getUTCFullYear()
  const m = String(base.getUTCMonth() + 1).padStart(2, '0')
  const day = String(base.getUTCDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/**
 * Probation (employees) and internship (interns) completions.
 * - Employee probation end = start_date + `probationMonths` (default 6).
 * - Intern end = start_date + `durationMonths` (from the record).
 * Returns items whose completion is within [-pastDays, windowDays] of today.
 * We never change status — this is purely informational for HR follow-up.
 */
export function probationTracking(
  people,
  todayISO,
  { probationMonths = 6, windowDays = 30, pastDays = 7 } = {},
) {
  const items = []
  for (const p of people || []) {
    if (!p.startDate) continue
    const name = `${p.firstName || ''} ${p.lastName || ''}`.trim()
    if (p.role === 'employee') {
      const end = addMonthsISO(p.startDate, probationMonths)
      const d = daysUntil(todayISO, end)
      if (d !== null && d <= windowDays && d >= -pastDays) {
        items.push({
          type: 'probation',
          personId: p.id,
          name,
          department: p.department || '',
          startDate: dateOnly(p.startDate),
          endDate: end,
          daysUntil: d,
          status: p.status || '',
        })
      }
    } else if (p.role === 'intern' && p.durationMonths) {
      const end = addMonthsISO(p.startDate, p.durationMonths)
      const d = daysUntil(todayISO, end)
      if (d !== null && d <= windowDays && d >= -pastDays) {
        items.push({
          type: 'internship',
          personId: p.id,
          name,
          department: p.department || '',
          startDate: dateOnly(p.startDate),
          endDate: end,
          daysUntil: d,
          status: p.status || '',
        })
      }
    }
  }
  return items.sort((a, b) => a.daysUntil - b.daysUntil)
}

// ── Input validation for the write endpoints (shared, backend-enforced) ─────
export const FEEDBACK_CATEGORIES = [
  'general',
  'workplace',
  'team',
  'suggestion',
]
export const RECOGNITION_CATEGORIES = [
  'teamwork',
  'innovation',
  'project',
  'leadership',
  'contribution',
]
export const TASK_PRIORITIES = ['low', 'medium', 'high']
export const TASK_STATUSES = ['pending', 'completed']

export function pickCategory(value, allowed, fallback) {
  return allowed.includes(value) ? value : fallback
}
