import { useCallback, useEffect, useState } from 'react'
import { Wallet, Loader2, Pencil, Check, X } from 'lucide-react'
import { api } from '../../lib/api'
import type { LeaveBalanceResponse, LeaveBalanceRow } from '../../types'
import { LEAVE_TYPE_META } from '../../lib/leave'

/**
 * Shows annual leave balances. Employees see their own (personId omitted);
 * HR passes a personId and may set entitlements when `editable` is true.
 */
export default function LeaveBalanceCard({
  personId,
  editable = false,
  title = 'Leave balance',
}: {
  personId?: string
  editable?: boolean
  title?: string
}) {
  const [data, setData] = useState<LeaveBalanceResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editType, setEditType] = useState('')
  const [draft, setDraft] = useState('')
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setData(await api.leaveBalances(personId))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load balances.')
    } finally {
      setLoading(false)
    }
  }, [personId])

  useEffect(() => {
    load()
  }, [load])

  async function saveEntitlement(row: LeaveBalanceRow) {
    if (!data) return
    const entitled = parseInt(draft, 10)
    if (!Number.isFinite(entitled) || entitled < 0) return
    setSaving(true)
    try {
      await api.setEntitlement({
        personId: data.personId,
        year: data.year,
        type: row.type,
        entitled,
      })
      setEditType('')
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save entitlement.')
    } finally {
      setSaving(false)
    }
  }

  const rows = data?.balances ?? []
  const capped = rows.filter((r) => r.capped)
  const usedOnly = rows.filter((r) => !r.capped)

  return (
    <section className="card ring-grad p-6">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-bold text-slate-900">
          <Wallet size={18} className="text-brand-600" /> {title}
        </h2>
        {data && (
          <span className="chip bg-slate-100 text-slate-600">{data.year}</span>
        )}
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
        <div className="space-y-4">
          {capped.map((r) => {
            const meta = LEAVE_TYPE_META[r.type]
            const entitled = r.entitled ?? 0
            const pct =
              entitled > 0 ? Math.min(100, (r.used / entitled) * 100) : 0
            const editing = editType === r.type
            return (
              <div key={r.type}>
                <div className="mb-1.5 flex items-center justify-between text-sm">
                  <span className="flex items-center gap-1.5 font-medium text-slate-700">
                    <span className={`h-2 w-2 rounded-full ${meta.dot}`} />
                    {meta.label}
                  </span>
                  {editing ? (
                    <span className="flex items-center gap-1">
                      <input
                        type="number"
                        min={0}
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        className="input h-8 w-20 py-1"
                      />
                      <button
                        onClick={() => saveEntitlement(r)}
                        disabled={saving}
                        className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-100"
                        title="Save"
                      >
                        <Check size={15} />
                      </button>
                      <button
                        onClick={() => setEditType('')}
                        className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100"
                        title="Cancel"
                      >
                        <X size={15} />
                      </button>
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900">
                        {r.remaining} left
                      </span>
                      <span className="text-xs text-slate-400">
                        {r.used}/{entitled}
                      </span>
                      {editable && (
                        <button
                          onClick={() => {
                            setEditType(r.type)
                            setDraft(String(entitled))
                          }}
                          className="grid h-7 w-7 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-brand-600"
                          title="Edit entitlement"
                        >
                          <Pencil size={13} />
                        </button>
                      )}
                    </span>
                  )}
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${
                      pct >= 100
                        ? 'bg-rose-400'
                        : 'bg-gradient-to-r from-brand-600 to-accent-500'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            )
          })}

          {usedOnly.length > 0 && (
            <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
              {usedOnly.map((r) => (
                <span
                  key={r.type}
                  className={`chip ${LEAVE_TYPE_META[r.type].chip}`}
                >
                  {LEAVE_TYPE_META[r.type].label}: {r.used} used
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  )
}
