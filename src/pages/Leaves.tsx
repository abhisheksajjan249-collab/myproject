import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Plus, CalendarDays, Check, X, Trash2, Clock, RefreshCw } from 'lucide-react'
import { useHR } from '../context/HRContext'
import PageHeader from '../components/PageHeader'
import Avatar from '../components/Avatar'
import Modal from '../components/Modal'
import Toast from '../components/Toast'
import LeaveForm from '../components/LeaveForm'
import { LEAVE_TYPE_META, leaveDays, leavesOnDate, todayISO } from '../lib/leave'
import { formatDate } from '../lib/format'
import type { Leave } from '../types'

function TypeChip({ type }: { type: Leave['type'] }) {
  const m = LEAVE_TYPE_META[type]
  return (
    <span className={`chip ${m.chip}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${m.dot}`} />
      {m.label}
    </span>
  )
}

export default function Leaves() {
  const { people, leaves, getPerson, addLeave, updateLeave, removeLeave, reload } =
    useHR()
  const [open, setOpen] = useState(false)
  const [toast, setToast] = useState('')
  const today = todayISO()

  // Keep pending requests current while HR stays on this page.
  useEffect(() => {
    const t = setInterval(() => reload().catch(() => {}), 15000)
    return () => clearInterval(t)
  }, [reload])

  const todays = useMemo(() => leavesOnDate(leaves, today), [leaves, today])
  const pending = useMemo(
    () => leaves.filter((l) => l.status === 'pending'),
    [leaves],
  )
  const all = useMemo(
    () => [...leaves].sort((a, b) => (a.from < b.from ? 1 : -1)),
    [leaves],
  )

  const nameOf = (id: string) => {
    const p = getPerson(id)
    return p ? `${p.firstName} ${p.lastName}` : id
  }

  return (
    <div>
      <PageHeader
        title="Leave management"
        subtitle="Mark time off, review requests and see who's away."
        action={
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                reload().catch(() => {})
                setToast('Refreshed')
              }}
              className="btn-ghost"
              title="Refresh"
            >
              <RefreshCw size={16} /> Refresh
            </button>
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={() => setOpen(true)}
              className="btn-primary"
            >
              <Plus size={18} /> Mark leave
            </motion.button>
          </div>
        }
      />

      {/* On leave today */}
      <section className="card ring-grad mb-6 p-6">
        <div className="mb-4 flex items-center gap-2">
          <CalendarDays size={18} className="text-brand-600" />
          <h2 className="font-bold text-slate-900">On leave today</h2>
          <span className="chip bg-brand-50 text-brand-700">{todays.length}</span>
        </div>
        {todays.length ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {todays.map((l) => {
              const p = getPerson(l.personId)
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
                      {nameOf(l.personId)}
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatDate(l.from)} → {formatDate(l.to)}
                    </p>
                  </div>
                  <TypeChip type={l.type} />
                </div>
              )
            })}
          </div>
        ) : (
          <p className="text-sm text-slate-500">
            Everyone is in today — no approved leave.
          </p>
        )}
      </section>

      {/* Pending requests */}
      {pending.length > 0 && (
        <section className="card mb-6 overflow-hidden">
          <div className="flex items-center gap-2 border-b border-slate-100 p-6">
            <Clock size={18} className="text-amber-500" />
            <h2 className="font-bold text-slate-900">Pending requests</h2>
            <span className="chip bg-amber-50 text-amber-700">
              {pending.length}
            </span>
          </div>
          <div className="divide-y divide-slate-100">
            {pending.map((l) => (
              <div key={l.id} className="flex flex-wrap items-center gap-4 px-6 py-4">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-slate-900">
                    {nameOf(l.personId)}
                  </p>
                  <p className="text-sm text-slate-500">
                    {formatDate(l.from)} → {formatDate(l.to)} ·{' '}
                    {leaveDays(l)} day(s)
                    {l.reason ? ` · ${l.reason}` : ''}
                  </p>
                </div>
                <TypeChip type={l.type} />
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      updateLeave(l.id, { status: 'approved' })
                      setToast(`Approved ${nameOf(l.personId)}'s leave`)
                    }}
                    className="btn bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                  >
                    <Check size={16} /> Approve
                  </button>
                  <button
                    onClick={() => {
                      updateLeave(l.id, { status: 'rejected' })
                      setToast('Request rejected')
                    }}
                    className="btn bg-rose-50 text-rose-600 hover:bg-rose-100"
                  >
                    <X size={16} /> Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* All records */}
      <section className="card overflow-hidden">
        <div className="border-b border-slate-100 p-6">
          <h2 className="font-bold text-slate-900">All leave records</h2>
          <p className="text-sm text-slate-500">{all.length} total</p>
        </div>
        {all.length ? (
          <div className="divide-y divide-slate-100">
            {all.map((l) => (
              <div key={l.id} className="flex flex-wrap items-center gap-4 px-6 py-4">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-slate-900">
                    {nameOf(l.personId)}
                  </p>
                  <p className="text-sm text-slate-500">
                    {formatDate(l.from)} → {formatDate(l.to)} · {leaveDays(l)}{' '}
                    day(s)
                  </p>
                </div>
                <TypeChip type={l.type} />
                <span
                  className={`chip ${
                    l.status === 'approved'
                      ? 'bg-emerald-50 text-emerald-700'
                      : l.status === 'pending'
                        ? 'bg-amber-50 text-amber-700'
                        : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {l.status}
                </span>
                <button
                  onClick={() => {
                    removeLeave(l.id)
                    setToast('Leave record removed')
                  }}
                  className="grid h-9 w-9 place-items-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                  title="Remove"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="p-6 text-sm text-slate-500">No leave records yet.</p>
        )}
      </section>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Mark leave"
        subtitle="Record approved time off for an employee or intern."
      >
        <LeaveForm
          mode="hr"
          people={people}
          onCancel={() => setOpen(false)}
          onSubmit={async (data) => {
            try {
              const l = await addLeave(data)
              setOpen(false)
              setToast(`Leave marked for ${nameOf(l.personId)}`)
            } catch (e) {
              setToast(e instanceof Error ? e.message : 'Failed to mark leave')
            }
          }}
        />
      </Modal>

      <Toast message={toast} onDone={() => setToast('')} />
    </div>
  )
}
