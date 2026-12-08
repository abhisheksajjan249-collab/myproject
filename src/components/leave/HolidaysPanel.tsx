import { useCallback, useEffect, useState } from 'react'
import { CalendarCheck, Plus, Trash2, Loader2 } from 'lucide-react'
import { api } from '../../lib/api'
import type { Holiday } from '../../types'
import { formatDate } from '../../lib/format'
import { todayLocalISO } from '../../lib/celebrate'

export default function HolidaysPanel({
  canManage = false,
}: {
  canManage?: boolean
}) {
  const [list, setList] = useState<Holiday[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [date, setDate] = useState('')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setList(await api.holidays())
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load holidays.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function add(e: React.FormEvent) {
    e.preventDefault()
    if (!date || !name.trim() || busy) return
    setBusy(true)
    try {
      await api.addHoliday({ date, name: name.trim() })
      setDate('')
      setName('')
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to add holiday.')
    } finally {
      setBusy(false)
    }
  }

  async function remove(id: string) {
    await api.deleteHoliday(id)
    await load()
  }

  const today = todayLocalISO()
  const upcoming = list.filter((h) => h.date >= today)

  return (
    <section className="card ring-grad p-6">
      <h2 className="mb-4 flex items-center gap-2 font-bold text-slate-900">
        <CalendarCheck size={18} className="text-brand-600" /> Holiday calendar
      </h2>

      {canManage && (
        <form onSubmit={add} className="mb-4 flex flex-col gap-2 sm:flex-row">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="input sm:w-44"
          />
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Holiday name (e.g. Diwali)"
            className="input flex-1"
          />
          <button
            type="submit"
            disabled={busy || !date || !name.trim()}
            className="btn-primary shrink-0"
          >
            {busy ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Plus size={16} />
            )}
            Add
          </button>
        </form>
      )}

      {error && (
        <p className="mb-3 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-600">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Loading…</p>
      ) : (canManage ? list : upcoming).length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
          {canManage ? 'No holidays added yet.' : 'No upcoming holidays.'}
        </p>
      ) : (
        <div className="divide-y divide-slate-100">
          {(canManage ? list : upcoming).map((h) => (
            <div key={h.id} className="flex items-center gap-3 py-2.5">
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600">
                <CalendarCheck size={16} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-slate-900">{h.name}</p>
                <p className="text-xs text-slate-500">{formatDate(h.date)}</p>
              </div>
              {canManage && (
                <button
                  onClick={() => remove(h.id)}
                  className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  title="Remove"
                >
                  <Trash2 size={15} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
