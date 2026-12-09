import { useCallback, useEffect, useState } from 'react'
import { Wallet, Loader2 } from 'lucide-react'
import { api } from '../../lib/api'
import type { LeaveBalanceResponse } from '../../types'
import { LEAVE_TYPE_META } from '../../lib/leave'

function currentMonth() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

/**
 * Monthly, role-based leave standing (employees 2/mo, interns 1/mo).
 * Resets each month, no carry-forward. Usage beyond the allowance shows as
 * "absent". Employees see their own; HR passes a personId.
 */
export default function LeaveBalanceCard({
  personId,
  title = 'Leave balance',
}: {
  personId?: string
  title?: string
}) {
  const [month, setMonth] = useState(currentMonth())
  const [data, setData] = useState<LeaveBalanceResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(
    async (m: string) => {
      setLoading(true)
      setError('')
      try {
        setData(await api.leaveBalances(personId, m))
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to load balance.')
      } finally {
        setLoading(false)
      }
    },
    [personId],
  )

  useEffect(() => {
    load(month)
  }, [load, month])

  const used = data?.used ?? 0
  const entitled = data?.entitled ?? 0
  const pct = entitled > 0 ? Math.min(100, (used / entitled) * 100) : 0

  return (
    <section className="card ring-grad p-6">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-bold text-slate-900">
          <Wallet size={18} className="text-brand-600" /> {title}
        </h2>
        <input
          type="month"
          value={month}
          onChange={(e) => e.target.value && setMonth(e.target.value)}
          className="input h-9 w-auto py-1"
        />
      </div>

      {error ? (
        <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-600">
          {error}
        </p>
      ) : loading ? (
        <p className="flex items-center gap-2 text-sm text-slate-500">
          <Loader2 size={15} className="animate-spin" /> Loading…
        </p>
      ) : (
        data && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-2xl border border-slate-200/70 bg-white/70 p-3">
                <p className="text-2xl font-extrabold text-slate-900">
                  {data.remaining}
                </p>
                <p className="text-xs font-medium text-slate-500">Remaining</p>
              </div>
              <div className="rounded-2xl border border-slate-200/70 bg-white/70 p-3">
                <p className="text-2xl font-extrabold text-slate-900">
                  {data.used}
                </p>
                <p className="text-xs font-medium text-slate-500">
                  Used of {data.entitled}
                </p>
              </div>
              <div
                className={`rounded-2xl border p-3 ${
                  data.absent > 0
                    ? 'border-rose-200 bg-rose-50'
                    : 'border-slate-200/70 bg-white/70'
                }`}
              >
                <p
                  className={`text-2xl font-extrabold ${
                    data.absent > 0 ? 'text-rose-600' : 'text-slate-900'
                  }`}
                >
                  {data.absent}
                </p>
                <p className="text-xs font-medium text-slate-500">Absent</p>
              </div>
            </div>

            <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full ${
                  data.absent > 0
                    ? 'bg-rose-400'
                    : 'bg-gradient-to-r from-brand-600 to-accent-500'
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>

            {Object.keys(data.byType).length > 0 && (
              <div className="flex flex-wrap gap-2">
                {Object.entries(data.byType).map(([type, n]) => {
                  const meta =
                    LEAVE_TYPE_META[type as keyof typeof LEAVE_TYPE_META]
                  return (
                    <span
                      key={type}
                      className={`chip ${meta ? meta.chip : 'bg-slate-100 text-slate-600'}`}
                    >
                      {meta ? meta.label : type}: {n}
                    </span>
                  )
                })}
              </div>
            )}

            <p className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-500">
              {data.role === 'intern' ? 'Interns' : 'Employees'} get{' '}
              <b>
                {data.entitled} paid leave day{data.entitled === 1 ? '' : 's'}
              </b>{' '}
              per month. Resets monthly · no carry-forward. Anything beyond the
              allowance (and unpaid leave) counts as absent.
            </p>
          </div>
        )
      )}
    </section>
  )
}
