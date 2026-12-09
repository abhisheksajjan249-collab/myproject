import { useState } from 'react'
import { motion } from 'framer-motion'
import { Loader2 } from 'lucide-react'
import type { LeaveType, NewLeave, Person } from '../types'
import { LEAVE_TYPE_META, todayISO } from '../lib/leave'

const TYPES = Object.keys(LEAVE_TYPE_META) as LeaveType[]

export default function LeaveForm({
  people,
  fixedPersonId,
  mode,
  onSubmit,
  onCancel,
}: {
  people?: Person[]
  fixedPersonId?: string
  mode: 'hr' | 'employee'
  onSubmit: (data: NewLeave) => void
  onCancel: () => void
}) {
  const [personId, setPersonId] = useState(
    fixedPersonId || people?.[0]?.id || '',
  )
  // Date of joining for the selected person — leave can't start before it.
  const joining = people?.find((p) => p.id === personId)?.startDate || ''
  const minDate = joining && joining > todayISO() ? joining : todayISO()
  const [type, setType] = useState<LeaveType>('casual')
  const [from, setFrom] = useState(todayISO())
  const [to, setTo] = useState(todayISO())
  const [reason, setReason] = useState('')
  const [dayPortion, setDayPortion] = useState<
    'full' | 'first_half' | 'second_half'
  >('full')
  const [err, setErr] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!personId) return setErr('Select an employee')
    if (!from || !to) return setErr('Pick a start and end date')
    if (from < todayISO()) return setErr('Leave cannot start before today.')
    if (joining && from < joining)
      return setErr(`Leave cannot start before the joining date (${joining}).`)
    if (to < from) return setErr('End date cannot be before the start date')
    setErr('')
    setSaving(true)
    await new Promise((r) => setTimeout(r, 450))
    onSubmit({
      personId,
      type,
      from,
      to,
      reason: reason.trim(),
      status: mode === 'hr' ? 'approved' : 'pending',
      dayPortion: from === to ? dayPortion : 'full',
      createdBy: mode,
    })
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      {mode === 'hr' && (
        <div>
          <label className="label">Employee</label>
          <select
            className="input"
            value={personId}
            onChange={(e) => setPersonId(e.target.value)}
          >
            {people?.map((p) => (
              <option key={p.id} value={p.id}>
                {p.firstName} {p.lastName} · {p.id}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="label">Leave type</label>
          <select
            className="input"
            value={type}
            onChange={(e) => setType(e.target.value as LeaveType)}
          >
            {TYPES.map((t) => (
              <option key={t} value={t}>
                {LEAVE_TYPE_META[t].label}
              </option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">From</label>
            <input
              type="date"
              className="input"
              min={minDate}
              value={from}
              onChange={(e) => {
                setFrom(e.target.value)
                if (to < e.target.value) setTo(e.target.value)
              }}
            />
          </div>
          <div>
            <label className="label">To</label>
            <input
              type="date"
              className="input"
              min={from || todayISO()}
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </div>
        </div>
      </div>

      {from === to && (
        <div>
          <label className="label">Duration</label>
          <select
            className="input"
            value={dayPortion}
            onChange={(e) =>
              setDayPortion(
                e.target.value as 'full' | 'first_half' | 'second_half',
              )
            }
          >
            <option value="full">Full day</option>
            <option value="first_half">First half (0.5 day)</option>
            <option value="second_half">Second half (0.5 day)</option>
          </select>
        </div>
      )}

      <div>
        <label className="label">Reason</label>
        <textarea
          className="input min-h-[80px] resize-y"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Optional note for the record"
        />
      </div>

      {err && (
        <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm font-medium text-rose-600">
          {err}
        </p>
      )}

      <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-5">
        <button type="button" className="btn-ghost" onClick={onCancel}>
          Cancel
        </button>
        <motion.button
          type="submit"
          className="btn-primary min-w-[150px]"
          disabled={saving}
          whileTap={{ scale: 0.97 }}
        >
          {saving ? (
            <>
              <Loader2 size={16} className="animate-spin" /> Saving…
            </>
          ) : mode === 'hr' ? (
            'Mark leave'
          ) : (
            'Request leave'
          )}
        </motion.button>
      </div>
    </form>
  )
}
