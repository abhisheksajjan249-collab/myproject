// Client-side celebration math for the employee's own dates. Mirrors the
// server helper (api/_engagement.js) but kept tiny and local-date based so the
// employee sees a countdown that matches their calendar.

export function todayLocalISO() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`
}

function parse(iso: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '')
  return m ? { y: +m[1], m: +m[2], d: +m[3] } : null
}

function diffDays(aISO: string, bISO: string) {
  const a = Date.parse(aISO.slice(0, 10) + 'T00:00:00Z')
  const b = Date.parse(bISO.slice(0, 10) + 'T00:00:00Z')
  return Math.round((b - a) / 86_400_000)
}

/** Next occurrence of a MM-DD (this/next year) with countdown + years since. */
export function nextOccurrence(sourceISO: string, todayISO = todayLocalISO()) {
  const src = parse(sourceISO)
  const today = parse(todayISO)
  if (!src || !today) return null
  const mk = (year: number) => {
    let day = src.d
    if (src.m === 2 && src.d === 29) {
      const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
      if (!leap) day = 28
    }
    return `${year}-${String(src.m).padStart(2, '0')}-${String(day).padStart(2, '0')}`
  }
  let occ = mk(today.y)
  if (diffDays(todayISO, occ) < 0) occ = mk(today.y + 1)
  return {
    date: occ,
    daysUntil: diffDays(todayISO, occ),
    yearsSince: +occ.slice(0, 4) - src.y,
  }
}

/** Human label like "today", "tomorrow", "in 5 days". */
export function countdownLabel(days: number) {
  if (days <= 0) return 'today'
  if (days === 1) return 'tomorrow'
  return `in ${days} days`
}

export const RECOGNITION_META: Record<
  string,
  { label: string; chip: string; emoji: string }
> = {
  teamwork: { label: 'Teamwork', chip: 'bg-sky-50 text-sky-700', emoji: '🤝' },
  innovation: {
    label: 'Innovation',
    chip: 'bg-violet-50 text-violet-700',
    emoji: '💡',
  },
  project: {
    label: 'Project',
    chip: 'bg-emerald-50 text-emerald-700',
    emoji: '🚀',
  },
  leadership: {
    label: 'Leadership',
    chip: 'bg-amber-50 text-amber-700',
    emoji: '🌟',
  },
  contribution: {
    label: 'Contribution',
    chip: 'bg-brand-50 text-brand-700',
    emoji: '🏆',
  },
}
