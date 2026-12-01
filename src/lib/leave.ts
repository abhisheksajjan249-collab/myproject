import type { Leave, LeaveType } from '../types'

export const LEAVE_TYPE_META: Record<
  LeaveType,
  { label: string; chip: string; dot: string }
> = {
  casual: { label: 'Casual', chip: 'bg-brand-50 text-brand-700', dot: 'bg-brand-500' },
  sick: { label: 'Sick', chip: 'bg-rose-50 text-rose-600', dot: 'bg-rose-500' },
  vacation: {
    label: 'Vacation',
    chip: 'bg-sky-50 text-sky-600',
    dot: 'bg-sky-500',
  },
  wfh: {
    label: 'Work from home',
    chip: 'bg-violet-50 text-violet-600',
    dot: 'bg-violet-500',
  },
  unpaid: {
    label: 'Unpaid',
    chip: 'bg-slate-100 text-slate-600',
    dot: 'bg-slate-400',
  },
}

export function todayISO() {
  return new Date().toISOString().slice(0, 10)
}

/** True when `dateISO` falls within the leave's (inclusive) range. */
export function coversDate(leave: Leave, dateISO: string) {
  return leave.from <= dateISO && dateISO <= leave.to
}

export function isOnLeave(leaves: Leave[], personId: string, dateISO = todayISO()) {
  return leaves.some(
    (l) =>
      l.personId === personId &&
      l.status === 'approved' &&
      coversDate(l, dateISO),
  )
}

/** Approved leaves active on `dateISO`. */
export function leavesOnDate(leaves: Leave[], dateISO = todayISO()) {
  return leaves.filter((l) => l.status === 'approved' && coversDate(l, dateISO))
}

export function leaveDays(leave: Leave) {
  const from = new Date(leave.from).getTime()
  const to = new Date(leave.to).getTime()
  return Math.max(1, Math.round((to - from) / 86_400_000) + 1)
}
