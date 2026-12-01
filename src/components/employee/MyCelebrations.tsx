import { Link } from 'react-router-dom'
import { Cake, Gift, PlusCircle } from 'lucide-react'
import { useHR } from '../../context/HRContext'
import { nextOccurrence, countdownLabel } from '../../lib/celebrate'
import { formatDate } from '../../lib/format'

export default function MyCelebrations() {
  const { session, getPerson } = useHR()
  const me = session?.personId ? getPerson(session.personId) : undefined
  if (!me) return null

  const anniv = me.startDate ? nextOccurrence(me.startDate) : null
  const bday = me.birthDate ? nextOccurrence(me.birthDate) : null

  return (
    <section className="card ring-grad p-5">
      <h2 className="mb-3 flex items-center gap-2 font-bold text-slate-900">
        <Gift size={18} className="text-brand-600" /> Your celebrations
      </h2>
      <div className="space-y-2.5">
        {anniv && anniv.yearsSince >= 1 ? (
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200/70 bg-white/70 p-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-600">
              <Gift size={18} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-slate-900">
                {anniv.yearsSince}-year work anniversary
              </p>
              <p className="text-xs text-slate-500">{formatDate(anniv.date)}</p>
            </div>
            <span className="text-sm font-semibold text-brand-600">
              {countdownLabel(anniv.daysUntil)}
            </span>
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200/70 bg-white/70 p-3 text-sm text-slate-500">
            Your first work anniversary is on the way — welcome aboard! 🎉
          </div>
        )}

        {bday ? (
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200/70 bg-white/70 p-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-rose-50 text-rose-500">
              <Cake size={18} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-slate-900">Your birthday</p>
              <p className="text-xs text-slate-500">{formatDate(bday.date)}</p>
            </div>
            <span className="text-sm font-semibold text-rose-500">
              {countdownLabel(bday.daysUntil)}
            </span>
          </div>
        ) : (
          <Link
            to="/me"
            className="flex items-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-3 text-sm font-medium text-slate-600 transition hover:border-brand-300 hover:text-brand-700"
          >
            <PlusCircle size={16} /> Add your birthday to get a countdown
          </Link>
        )}
      </div>
    </section>
  )
}
