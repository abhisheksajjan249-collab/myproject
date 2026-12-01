import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  PartyPopper,
  CalendarClock,
  Cake,
  Gift,
  UserPlus,
  TimerReset,
} from 'lucide-react'
import { api } from '../lib/api'
import type { EngagementResponse } from '../types'
import PageHeader from '../components/PageHeader'
import { IntelCard, Metric } from '../components/intelligence/shared'
import { countdownLabel } from '../lib/celebrate'
import { formatDate } from '../lib/format'
import RecognitionPanel from '../components/engagement/RecognitionPanel'
import HrTasksPanel from '../components/engagement/HrTasksPanel'
import FeedbackInbox from '../components/engagement/FeedbackInbox'

export default function Engagement() {
  const [data, setData] = useState<EngagementResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setData(await api.engagement())
    } catch (e) {
      setError(
        e instanceof Error ? e.message : 'Failed to load engagement data.',
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  return (
    <div>
      <PageHeader
        title="Employee Engagement"
        subtitle="Celebrations, follow-ups, recognition and the employee voice — all in one place."
      />

      {error ? (
        <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-600">
          {error}
        </p>
      ) : (
        <div className="space-y-6">
          {/* Summary metrics */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Metric label="On leave today" value={data?.onLeaveToday ?? '—'} />
            <Metric
              label="Pending tasks"
              value={data?.tasksSummary.pending ?? '—'}
            />
            <Metric
              label="Overdue tasks"
              value={data?.tasksSummary.overdue ?? '—'}
            />
            <Metric
              label="New feedback"
              value={data?.feedbackSummary.new ?? '—'}
            />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Celebrations */}
            <IntelCard
              title="Upcoming celebrations"
              subtitle={`Next ${data?.windowDays ?? 30} days`}
              icon={<PartyPopper size={18} />}
            >
              {loading ? (
                <p className="text-sm text-slate-500">Loading…</p>
              ) : data && data.celebrations.length > 0 ? (
                <div className="space-y-2">
                  {data.celebrations.map((c) => (
                    <div
                      key={`${c.personId}-${c.type}`}
                      className="flex items-center gap-3 rounded-2xl border border-slate-200/70 bg-white/70 p-3"
                    >
                      <div className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-600">
                        {c.type === 'birthday' ? (
                          <Cake size={18} />
                        ) : (
                          <Gift size={18} />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-slate-900">
                          {c.name}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {c.type === 'birthday'
                            ? 'Birthday'
                            : `${c.years}-year work anniversary`}{' '}
                          · {c.department}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-brand-600">
                          {countdownLabel(c.daysUntil)}
                        </p>
                        <p className="text-xs text-slate-400">
                          {formatDate(c.date)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
                  No celebrations in this window. Add birthdays from employee
                  profiles to see more.
                </p>
              )}
            </IntelCard>

            {/* Probation & internship tracking */}
            <IntelCard
              title="Probation & internship tracking"
              subtitle="Approaching completion — informational only"
              icon={<CalendarClock size={18} />}
            >
              {loading ? (
                <p className="text-sm text-slate-500">Loading…</p>
              ) : data && data.tracking.length > 0 ? (
                <div className="space-y-2">
                  {data.tracking.map((t) => (
                    <div
                      key={`${t.personId}-${t.type}`}
                      className="flex items-center gap-3 rounded-2xl border border-slate-200/70 bg-white/70 p-3"
                    >
                      <div className="grid h-10 w-10 place-items-center rounded-xl bg-slate-100 text-slate-500">
                        <TimerReset size={18} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-slate-900">
                          {t.name}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {t.type === 'probation'
                            ? 'Probation ends'
                            : 'Internship ends'}{' '}
                          {formatDate(t.endDate)} · {t.department}
                        </p>
                      </div>
                      <span
                        className={`chip ${
                          t.daysUntil < 0
                            ? 'bg-rose-50 text-rose-600'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {t.daysUntil < 0
                          ? `${Math.abs(t.daysUntil)}d ago`
                          : countdownLabel(t.daysUntil)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
                  No probation or internship completions in this window.
                </p>
              )}
            </IntelCard>
          </div>

          {/* Recent registrations */}
          <IntelCard
            title="Recent registrations"
            subtitle="Latest people added"
            icon={<UserPlus size={18} />}
          >
            {data && data.recentRegistrations.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {data.recentRegistrations.map((r) => (
                  <Link
                    key={r.id}
                    to={`/people/${r.id}`}
                    className="flex items-center justify-between gap-3 py-2.5 transition hover:opacity-80"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-900">
                        {r.name}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {r.role === 'employee' ? 'Employee' : 'Intern'} ·{' '}
                        {r.department}
                      </p>
                    </div>
                    <span className="text-xs text-slate-400">
                      {formatDate(r.createdAt)}
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">No registrations yet.</p>
            )}
          </IntelCard>

          {/* Interactive panels */}
          <RecognitionPanel />
          <HrTasksPanel />
          <FeedbackInbox />
        </div>
      )}
    </div>
  )
}
