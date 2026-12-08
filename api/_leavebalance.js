// Pure leave-balance math (no DB) — unit-testable.
//
// "Used" is derived from the employee's existing APPROVED leave records, so we
// never duplicate data; entitlements come from the leave_balances table (with
// sensible defaults when HR hasn't set a custom value).

// Capped types have an annual entitlement; used-only types are tracked but not
// capped (work-from-home / unpaid don't consume an allowance).
export const TRACKED_TYPES = ['casual', 'sick', 'vacation']
export const USED_ONLY_TYPES = ['wfh', 'unpaid']
export const DEFAULT_ENTITLEMENTS = { casual: 12, sick: 8, vacation: 15 }

/** Inclusive whole-day count for a leave (from..to), minimum 1. */
export function leaveDaysInclusive(from, to) {
  const a = Date.parse(String(from).slice(0, 10) + 'T00:00:00Z')
  const b = Date.parse(String(to).slice(0, 10) + 'T00:00:00Z')
  if (Number.isNaN(a) || Number.isNaN(b)) return 0
  return Math.max(1, Math.round((b - a) / 86_400_000) + 1)
}

/** Days used per type from APPROVED leaves starting in the given year. */
export function usedByType(leaves, year) {
  const used = {}
  const y = String(year)
  for (const l of leaves || []) {
    if (l.status !== 'approved') continue
    if (String(l.from).slice(0, 4) !== y) continue
    used[l.type] = (used[l.type] || 0) + leaveDaysInclusive(l.from, l.to)
  }
  return used
}

/**
 * Build the balance rows for a person/year.
 * @param leaves       that person's leave records (any status)
 * @param year         e.g. 2026
 * @param entitlements optional { type: number } overrides (from leave_balances)
 */
export function computeBalances(leaves, year, entitlements = {}) {
  const used = usedByType(leaves, year)
  const rows = []
  for (const type of TRACKED_TYPES) {
    const entitled = Number.isFinite(entitlements[type])
      ? entitlements[type]
      : DEFAULT_ENTITLEMENTS[type]
    const u = used[type] || 0
    rows.push({
      type,
      entitled,
      used: u,
      remaining: Math.max(0, entitled - u),
      capped: true,
    })
  }
  for (const type of USED_ONLY_TYPES) {
    rows.push({
      type,
      entitled: null,
      used: used[type] || 0,
      remaining: null,
      capped: false,
    })
  }
  return rows
}
