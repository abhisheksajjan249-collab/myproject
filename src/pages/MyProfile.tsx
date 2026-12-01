import { motion } from 'framer-motion'
import {
  Mail,
  Phone,
  MapPin,
  Calendar,
  Briefcase,
  Building2,
  GraduationCap,
  UserCog,
  Wallet,
} from 'lucide-react'
import { useHR } from '../context/HRContext'
import Avatar from '../components/Avatar'
import StatusBadge from '../components/StatusBadge'
import PageHeader from '../components/PageHeader'
import { formatDate, formatINR, tenure } from '../lib/format'

export default function MyProfile() {
  const { session, getPerson } = useHR()
  const person = session?.personId ? getPerson(session.personId) : undefined

  if (!person) {
    return (
      <div className="card-solid grid place-items-center gap-3 p-16 text-center">
        <p className="font-semibold text-slate-700">Profile not found</p>
        <p className="text-sm text-slate-500">
          Your record may have been removed. Please contact HR.
        </p>
      </div>
    )
  }

  const info = [
    { icon: Mail, label: 'Email', value: person.email },
    { icon: Phone, label: 'Phone', value: person.phone },
    { icon: Building2, label: 'Department', value: person.department },
    { icon: Briefcase, label: 'Position', value: person.position },
    { icon: MapPin, label: 'Location', value: person.location },
    { icon: Calendar, label: 'Start date', value: formatDate(person.startDate) },
  ]
  const extra =
    person.role === 'employee'
      ? [
          {
            icon: UserCog,
            label: 'Employment type',
            value: person.employmentType?.replace('_', ' ') ?? '—',
          },
          { icon: Wallet, label: 'Annual CTC', value: formatINR(person.salary) },
          { icon: UserCog, label: 'Manager', value: person.manager || '—' },
        ]
      : [
          { icon: UserCog, label: 'Mentor', value: person.mentor || '—' },
          {
            icon: GraduationCap,
            label: 'University',
            value: person.university || '—',
          },
          {
            icon: Calendar,
            label: 'Duration',
            value: person.durationMonths ? `${person.durationMonths} months` : '—',
          },
          { icon: Wallet, label: 'Stipend', value: formatINR(person.stipend) },
        ]

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="My Profile"
        subtitle="Your details as recorded by HR. Contact HR to request changes."
      />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="card overflow-hidden"
      >
        <div className="h-1.5 w-full bg-gradient-to-r from-brand-500 to-accent-400" />
        <div className="p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <Avatar
                first={person.firstName}
                last={person.lastName}
                color={person.avatarColor}
                size={72}
              />
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
                  {person.firstName} {person.lastName}
                </h1>
                <p className="mt-0.5 text-slate-500">
                  {person.position} · {person.id}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`chip ${
                  person.role === 'employee'
                    ? 'bg-brand-50 text-brand-700'
                    : 'bg-sky-50 text-sky-600'
                }`}
              >
                {person.role === 'employee' ? 'Employee' : 'Intern'}
              </span>
              <StatusBadge status={person.status} />
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
            {[...info, ...extra].map((item, i) => (
              <div key={item.label + i} className="flex items-start gap-3">
                <div className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-500">
                  <item.icon size={17} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    {item.label}
                  </p>
                  <p className="truncate font-medium capitalize text-slate-800">
                    {item.value}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 border-t border-slate-100 pt-5 text-sm text-slate-400">
            {tenure(person.startDate)} with CodeOrigin.AI
          </div>
        </div>
      </motion.div>
    </div>
  )
}
