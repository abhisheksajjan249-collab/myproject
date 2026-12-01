import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Plus, CalendarDays } from 'lucide-react'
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

export default function TimeOff() {
  const { session, people, leaves, getPerson, addLeave, reload } = useHR()
  const meId = session?.personId ?? ''
  const [open, setOpen] = useState(false)
  const [toast, setToast] = useState('')
  const today = todayISO()

  // Reflect HR approvals/rejections without re-login.
  useEffect(() => {
    const t = setInterval(() => reload().catch(() => {}), 15000)
    return () => clearInterval(t)
  }, [reload])

  const out = useMemo(() => leavesOnDate(leaves, today), [leaves, today])
  const mine = useMemo(
    () =>
      leaves
        .filter((l) => l.personId === meId)
        .sort((a, b) => (a.from < b.from ? 1 : -1)),
    [leaves, meId],
  )

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title="Time off"
        subtitle="See who's out today and manage your own leave."
        action={
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={() => setOpen(true)}
            className="btn-primary"
          >
            <Plus size={18} /> Request leave
          </motion.button>
        }
      />

      {/* Out of office today */}
      <section className="card ring-grad mb-6 p-6">
        <div className="mb-4 flex items-center gap-2">
          <CalendarDays size={18} className="text-brand-600" />
          <h2 className="font-bold text-slate-900">Out of office today</h2>
          <span className="chip bg-brand-50 text-brand-700">{out.length}</span>
        </div>
        {out.length ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {out.map((l) => {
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
                      {p ? `${p.firstName} ${p.lastName}` : l.personId}
                      {l.personId === meId && (
                        <span className="ml-1 text-xs text-slate-400">(you)</span>
                      )}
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
            The whole team is in today 🎉
          </p>
        )}
      </section>

      {/* My leave */}
      <section className="card overflow-hidden">
        <div className="border-b border-slate-100 p-6">
          <h2 className="font-bold text-slate-900">My leave</h2>
          <p className="text-sm text-slate-500">
            Your requests and approved time off
          </p>
        </div>
        {mine.length ? (
          <div className="divide-y divide-slate-100">
            {mine.map((l) => (
              <div key={l.id} className="flex flex-wrap items-center gap-4 px-6 py-4">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-slate-900">
                    {formatDate(l.from)} → {formatDate(l.to)}
                  </p>
                  <p className="text-sm text-slate-500">
                    {leaveDays(l)} day(s)
                    {l.reason ? ` · ${l.reason}` : ''}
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
              </div>
            ))}
          </div>
        ) : (
          <div className="p-6 text-sm text-slate-500">
            You have no leave on record. Use “Request leave” to apply.
          </div>
        )}
      </section>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Request leave"
        subtitle="Your request goes to HR for approval."
      >
        <LeaveForm
          mode="employee"
          fixedPersonId={meId}
          people={people}
          onCancel={() => setOpen(false)}
          onSubmit={(data) => {
            addLeave(data)
            setOpen(false)
            setToast('Leave request submitted for approval')
          }}
        />
      </Modal>

      <Toast message={toast} onDone={() => setToast('')} />
    </div>
  )
}
