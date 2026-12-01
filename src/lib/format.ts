import type { Status } from '../types'

export function initials(first: string, last: string) {
  return `${first[0] ?? ''}${last[0] ?? ''}`.toUpperCase()
}

export function formatDate(iso: string) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function formatINR(amount?: number) {
  if (amount == null) return '—'
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount)
}

export function tenure(iso: string) {
  if (!iso) return '—'
  const start = new Date(iso).getTime()
  const months = Math.max(
    0,
    Math.round((Date.now() - start) / (1000 * 60 * 60 * 24 * 30.44)),
  )
  if (months < 12) return `${months} mo`
  const years = Math.floor(months / 12)
  const rem = months % 12
  return rem ? `${years}y ${rem}m` : `${years}y`
}

export const STATUS_META: Record<
  Status,
  { label: string; dot: string; chip: string }
> = {
  active: {
    label: 'Active',
    dot: 'bg-emerald-500',
    chip: 'bg-emerald-50 text-emerald-700',
  },
  onboarding: {
    label: 'Onboarding',
    dot: 'bg-amber-500',
    chip: 'bg-amber-50 text-amber-700',
  },
  on_leave: {
    label: 'On leave',
    dot: 'bg-sky-500',
    chip: 'bg-sky-50 text-sky-700',
  },
  completed: {
    label: 'Completed',
    dot: 'bg-slate-400',
    chip: 'bg-slate-100 text-slate-600',
  },
}
