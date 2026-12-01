import { CalendarDays } from 'lucide-react'
import type { Leave, Person } from '../types'
import Avatar from './Avatar'
import { LEAVE_TYPE_META, leavesOnDate } from '../lib/leave'
import { formatDate } from '../lib/format'

/**
 * Shows everyone (employees AND interns) whose approved leave covers today,
 * with a live count, names, role, leave type and dates.
 */
export default function OnLeaveToday({
  leaves,
  getPerson,
  meId,
  title = 'On leave today',
  empty = 'Everyone is in today 🎉',
  className = '',
}: {
  leaves: Leave[]
  getPerson: (id: string) => Person | undefined
  meId?: string
  title?: string
  empty?: string
  className?: string
}) {
  const out = leavesOnDate(leaves)

  return (
    <section className={`card ring-grad p-6 ${className}`}>
      <div className="mb-4 flex items-center gap-2">
        <CalendarDays size={18} className="text-brand-600" />
        <h2 className="font-bold text-slate-900">{title}</h2>
        <span className="chip bg-brand-50 text-brand-700">{out.length}</span>
      </div>

      {out.length ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {out.map((l) => {
            const p = getPerson(l.personId)
            const name = p ? `${p.firstName} ${p.lastName}` : l.personId
            const m = LEAVE_TYPE_META[l.type]
            return (
              <div
                key={l.id}
                className="flex items-center gap-3 rounded-2xl border border-slate-200/70 bg-white/70 p-4"
              >
                {p && (
                  <Avatar
                    first={p.firstName}
                    last={p.lastName}
                    color={p.avatarColor}
                    size={44}
                  />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-slate-900">
                    {name}
                    {meId && l.personId === meId && (
                      <span className="ml-1 text-xs text-slate-400">(you)</span>
                    )}
                  </p>
                  <p className="text-xs text-slate-500">
                    {formatDate(l.from)} → {formatDate(l.to)}
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {p && (
                      <span
                        className={`chip ${
                          p.role === 'employee'
                            ? 'bg-brand-50 text-brand-700'
                            : 'bg-sky-50 text-sky-600'
                        }`}
                      >
                        {p.role === 'employee' ? 'Employee' : 'Intern'}
                      </span>
                    )}
                    <span className={`chip ${m.chip}`}>{m.label}</span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <p className="text-sm text-slate-500">{empty}</p>
      )}
    </section>
  )
}
