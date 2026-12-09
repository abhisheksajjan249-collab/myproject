// Monthly, role-based leave policy (pure, unit-tested).
//
// Policy:
//   • Employees get 2 PAID leave days per month, interns get 1.
//   • The allowance is per calendar month and does NOT carry forward — it is
//     computed, so every employee/intern automatically has their monthly
//     allowance the moment HR registers them (no manual crediting).
//   • Half-day leaves (first-half / second-half of a single day) count as 0.5.
//   • "Used" counts paid leave types (casual/sick/vacation). Anything beyond the
//     monthly allowance — plus any `unpaid` leave — is reported as ABSENT.
//     WFH is not an absence and is not counted.

export const MONTHLY_ENTITLEMENT = { employee: 2, intern: 1 }
export const PAID_TYPES = ['casual', 'sick', 'vacation']
export const DAY_PORTIONS = ['full', 'first_half', 'second_half']

export function monthKey(v) {
  return v ? String(v).slice(0, 7) : ''
}

export function inclusiveDays(from, to) {
  const a = Date.parse(String(from).slice(0, 10) + 'T00:00:00Z')
  const b = Date.parse(String(to).slice(0, 10) + 'T00:00:00Z')
  if (Number.isNaN(a) || Number.isNaN(b)) return 0
  return Math.max(1, Math.round((b - a) / 86_400_000) + 1)
}

/** Day value of a leave; a single-day first/second-half leave counts as 0.5. */
export function leaveDayValue(leave) {
  const portion = leave.dayPortion || leave.day_portion || 'full'
  if (leave.from === leave.to && portion !== 'full') return 0.5
  return inclusiveDays(leave.from, leave.to)
}

export function monthlyEntitlement(role) {
  return MONTHLY_ENTITLEMENT[role] ?? 0
}

function round2(n) {
  return Math.round(n * 100) / 100
}

/**
 * Compute a person's leave standing for one month (key 'YYYY-MM').
 * Returns entitled / used (paid) / remaining / absent, plus a per-type split.
 * Leaves are attributed to the month of their start date.
 */
export function computeMonthlyBalance(role, leaves, mKey) {
  const entitled = monthlyEntitlement(role)
  let used = 0
  let unpaid = 0
  const byType = {}
  for (const l of leaves || []) {
    if (l.status !== 'approved') continue
    if (monthKey(l.from) !== mKey) continue
    const v = leaveDayValue(l)
    byType[l.type] = round2((byType[l.type] || 0) + v)
    if (l.type === 'unpaid') unpaid += v
    else if (PAID_TYPES.includes(l.type)) used += v
    // 'wfh' is intentionally ignored (not an absence)
  }
  const overflow = Math.max(0, used - entitled)
  return {
    month: mKey,
    role,
    entitled,
    used: round2(used),
    remaining: round2(Math.max(0, entitled - used)),
    absent: round2(overflow + unpaid),
    byType,
  }
}
