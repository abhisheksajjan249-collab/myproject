import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Bell, Clock, CalendarDays, UserPlus, CheckCircle2 } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useHR } from '../context/HRContext'
import { leavesOnDate, todayISO, LEAVE_TYPE_META } from '../lib/leave'
import { formatDate } from '../lib/format'

interface Notif {
  id: string
  icon: LucideIcon
  tone: string
  title: string
  body: string
}

const READ_LS = 'co.hr.notif.read.v1'

export default function NotificationBell() {
  const { isHR, session, people, leaves } = useHR()
  const [open, setOpen] = useState(false)
  const [read, setRead] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(READ_LS) || '[]')
    } catch {
      return []
    }
  })
  const ref = useRef<HTMLDivElement>(null)

  const items = useMemo<Notif[]>(() => {
    const today = todayISO()
    const nameOf = (id: string) => {
      const p = people.find((x) => x.id === id)
      return p ? `${p.firstName} ${p.lastName}` : id
    }
    const list: Notif[] = []

    if (isHR) {
      leaves
        .filter((l) => l.status === 'pending')
        .forEach((l) =>
          list.push({
            id: 'pl-' + l.id,
            icon: Clock,
            tone: 'bg-amber-50 text-amber-600',
            title: 'Leave request',
            body: `${nameOf(l.personId)} requested ${LEAVE_TYPE_META[l.type].label} (${formatDate(l.from)}–${formatDate(l.to)})`,
          }),
        )
      const out = leavesOnDate(leaves, today)
      if (out.length)
        list.push({
          id: 'out-' + today,
          icon: CalendarDays,
          tone: 'bg-brand-50 text-brand-600',
          title: 'On leave today',
          body: `${out.length} ${out.length === 1 ? 'person is' : 'people are'} out today`,
        })
      ;[...people]
        .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
        .slice(0, 2)
        .forEach((p) =>
          list.push({
            id: 'reg-' + p.id,
            icon: UserPlus,
            tone: 'bg-emerald-50 text-emerald-600',
            title: 'Team member',
            body: `${p.firstName} ${p.lastName} · ${p.position}`,
          }),
        )
    } else {
      leaves
        .filter((l) => l.personId === session?.personId && l.status !== 'pending')
        .slice(0, 4)
        .forEach((l) =>
          list.push({
            id: 'ml-' + l.id,
            icon: CheckCircle2,
            tone:
              l.status === 'approved'
                ? 'bg-emerald-50 text-emerald-600'
                : 'bg-rose-50 text-rose-600',
            title: `Leave ${l.status}`,
            body: `${LEAVE_TYPE_META[l.type].label} · ${formatDate(l.from)}–${formatDate(l.to)}`,
          }),
        )
      const out = leavesOnDate(leaves, today).filter(
        (l) => l.personId !== session?.personId,
      )
      if (out.length)
        list.push({
          id: 'out-' + today,
          icon: CalendarDays,
          tone: 'bg-brand-50 text-brand-600',
          title: 'Out of office',
          body: `${out.length} teammate${out.length === 1 ? '' : 's'} out today`,
        })
    }
    return list
  }, [isHR, session, people, leaves])

  const unread = items.filter((i) => !read.includes(i.id)).length

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    if (open) document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [open])

  function toggle() {
    const next = !open
    setOpen(next)
    if (next && items.length) {
      const ids = items.map((i) => i.id)
      setRead(ids)
      localStorage.setItem(READ_LS, JSON.stringify(ids))
    }
  }

  return (
    <div ref={ref} className="relative">
      <button
        onClick={toggle}
        aria-label="Notifications"
        className="relative grid h-10 w-10 place-items-center rounded-xl text-slate-500 transition hover:bg-slate-100"
      >
        <Bell size={19} />
        {unread > 0 && (
          <span className="absolute right-1.5 top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-accent-500 px-1 text-[10px] font-bold text-white ring-2 ring-white">
            {unread}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <p className="font-bold text-slate-900">Notifications</p>
              <span className="chip bg-slate-100 text-slate-500">
                {items.length}
              </span>
            </div>
            <div className="max-h-96 overflow-y-auto">
              {items.length ? (
                items.map((n) => (
                  <div
                    key={n.id}
                    className="flex items-start gap-3 border-b border-slate-50 px-4 py-3 last:border-0"
                  >
                    <div className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-lg ${n.tone}`}>
                      <n.icon size={17} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-800">
                        {n.title}
                      </p>
                      <p className="text-sm text-slate-500">{n.body}</p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="px-4 py-10 text-center text-sm text-slate-400">
                  You're all caught up 🎉
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
