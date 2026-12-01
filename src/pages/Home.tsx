import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { CalendarDays, Plus, UserCircle, Clock, CheckCircle2 } from 'lucide-react'
import { useHR } from '../context/HRContext'
import Hero from '../components/Hero'
import Avatar from '../components/Avatar'
import AnnouncementList from '../components/AnnouncementList'
import { LEAVE_TYPE_META, leavesOnDate, todayISO } from '../lib/leave'
import { formatDate } from '../lib/format'

export default function Home() {
  const { session, people, leaves, announcements } = useHR()
  const me = people.find((p) => p.id === session?.personId)
  const today = todayISO()

  const out = useMemo(() => leavesOnDate(leaves, today), [leaves, today])
  const mine = useMemo(
    () => leaves.filter((l) => l.personId === session?.personId),
    [leaves, session],
  )
  const pending = mine.filter((l) => l.status === 'pending').length
  const approved = mine.filter((l) => l.status === 'approved').length
  const first = session?.name?.split(' ')[0] ?? 'there'

  return (
    <div>
      <Hero
        title={`Hi ${first} 👋`}
        subtitle="Here's your day at CodeOrigin.AI — announcements, who's out, and your time off."
      >
        <div className="flex flex-wrap gap-3">
          <Link
            to="/timeoff"
            className="inline-flex items-center gap-2 rounded-2xl bg-white px-4 py-2.5 text-sm font-semibold text-brand-700 shadow transition hover:bg-white/90"
          >
            <Plus size={16} /> Request leave
          </Link>
          <Link
            to="/me"
            className="inline-flex items-center gap-2 rounded-2xl bg-white/15 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/25"
          >
            <UserCircle size={16} /> My profile
          </Link>
        </div>
      </Hero>

      {/* quick stats */}
      <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
        {[
          { label: 'Out today', value: out.length, icon: CalendarDays, grad: 'from-brand-600 to-brand-400' },
          { label: 'My pending', value: pending, icon: Clock, grad: 'from-amber-500 to-orange-400' },
          { label: 'My approved', value: approved, icon: CheckCircle2, grad: 'from-emerald-500 to-teal-400' },
        ].map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
            className="card flex items-center gap-3 p-4"
          >
            <div className={`grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br ${s.grad} text-white shadow-lg`}>
              <s.icon size={20} />
            </div>
            <div>
              <p className="text-2xl font-extrabold text-slate-900">{s.value}</p>
              <p className="text-xs font-medium text-slate-500">{s.label}</p>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <h2 className="mb-3 font-bold text-slate-900">Announcements</h2>
          <AnnouncementList
            items={announcements}
            emptyLabel="No announcements right now."
          />
        </div>

        <div className="lg:col-span-2">
          <h2 className="mb-3 font-bold text-slate-900">Out of office today</h2>
          <div className="card p-4">
            {out.length ? (
              <div className="space-y-3">
                {out.map((l) => {
                  const p = people.find((x) => x.id === l.personId)
                  return (
                    <div key={l.id} className="flex items-center gap-3">
                      {p && (
                        <Avatar
                          first={p.firstName}
                          last={p.lastName}
                          color={p.avatarColor}
                          size={38}
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {p ? `${p.firstName} ${p.lastName}` : l.personId}
                          {l.personId === session?.personId && (
                            <span className="ml-1 text-xs text-slate-400">(you)</span>
                          )}
                        </p>
                        <p className="text-xs text-slate-500">
                          {formatDate(l.from)} → {formatDate(l.to)}
                        </p>
                      </div>
                      <span className={`chip ${LEAVE_TYPE_META[l.type].chip}`}>
                        {LEAVE_TYPE_META[l.type].label}
                      </span>
                    </div>
                  )
                })}
              </div>
            ) : (
              <p className="text-sm text-slate-500">Everyone is in today 🎉</p>
            )}
          </div>

          {me && (
            <Link
              to="/me"
              className="card mt-4 flex items-center gap-3 p-4 transition hover:shadow-glow"
            >
              <Avatar
                first={me.firstName}
                last={me.lastName}
                color={me.avatarColor}
                size={44}
              />
              <div className="min-w-0">
                <p className="truncate font-semibold text-slate-900">
                  {me.firstName} {me.lastName}
                </p>
                <p className="truncate text-sm text-slate-500">
                  {me.position} · {me.department}
                </p>
              </div>
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}
