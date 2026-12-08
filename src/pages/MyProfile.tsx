import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  Mail,
  Phone,
  MapPin,
  Calendar,
  Cake,
  Briefcase,
  Building2,
  GraduationCap,
  UserCog,
  Wallet,
  Pencil,
  Loader2,
} from 'lucide-react'
import { useHR } from '../context/HRContext'
import ProfilePhoto from '../components/files/ProfilePhoto'
import DocumentsPanel from '../components/files/DocumentsPanel'
import StatusBadge from '../components/StatusBadge'
import PageHeader from '../components/PageHeader'
import { formatDate, formatINR, tenure } from '../lib/format'

export default function MyProfile() {
  const { session, getPerson, updatePerson } = useHR()
  const person = session?.personId ? getPerson(session.personId) : undefined

  const [editing, setEditing] = useState(false)
  const [phone, setPhone] = useState('')
  const [location, setLocation] = useState('')
  const [birthDate, setBirthDate] = useState('')
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')

  function startEdit() {
    if (!person) return
    setPhone(person.phone || '')
    setLocation(person.location || '')
    setBirthDate(person.birthDate || '')
    setMsg('')
    setEditing(true)
  }

  async function save() {
    if (!person) return
    setSaving(true)
    setMsg('')
    try {
      await updatePerson(person.id, { phone, location, birthDate })
      setEditing(false)
      setMsg('Profile updated.')
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Failed to update profile.')
    } finally {
      setSaving(false)
    }
  }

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
    {
      icon: Calendar,
      label: 'Start date',
      value: formatDate(person.startDate),
    },
    {
      icon: Cake,
      label: 'Birthday',
      value: person.birthDate ? formatDate(person.birthDate) : '—',
    },
  ]
  const extra =
    person.role === 'employee'
      ? [
          {
            icon: UserCog,
            label: 'Employment type',
            value: person.employmentType?.replace('_', ' ') ?? '—',
          },
          {
            icon: Wallet,
            label: 'Annual CTC',
            value: formatINR(person.salary),
          },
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
            value: person.durationMonths
              ? `${person.durationMonths} months`
              : '—',
          },
          { icon: Wallet, label: 'Stipend', value: formatINR(person.stipend) },
        ]

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="My Profile"
        subtitle="Your details as recorded by HR. You can update your contact info and birthday."
        action={
          !editing && (
            <button onClick={startEdit} className="btn-ghost">
              <Pencil size={16} /> Edit my info
            </button>
          )
        }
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
              <ProfilePhoto
                personId={person.id}
                first={person.firstName}
                last={person.lastName}
                color={person.avatarColor}
                size={72}
                editable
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

          {editing && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="mt-6 overflow-hidden rounded-2xl border border-brand-100 bg-brand-50/40 p-5"
            >
              <p className="mb-3 text-sm font-semibold text-slate-700">
                Edit your contact details
              </p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="label">Phone</label>
                  <input
                    className="input"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 ....."
                  />
                </div>
                <div>
                  <label className="label">Location</label>
                  <input
                    className="input"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="City, Country"
                  />
                </div>
                <div>
                  <label className="label">Birthday</label>
                  <input
                    type="date"
                    className="input"
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                  />
                </div>
              </div>
              <div className="mt-4 flex items-center gap-2">
                <button
                  onClick={save}
                  disabled={saving}
                  className="btn-primary"
                >
                  {saving ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : null}
                  Save changes
                </button>
                <button
                  onClick={() => setEditing(false)}
                  className="btn-ghost"
                  disabled={saving}
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          )}

          {msg && !editing && (
            <p className="mt-4 rounded-xl bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700">
              {msg}
            </p>
          )}

          <div className="mt-8 border-t border-slate-100 pt-5 text-sm text-slate-400">
            {tenure(person.startDate)} with CodeOrigin.AI
          </div>
        </div>
      </motion.div>

      <div className="mt-6">
        <DocumentsPanel personId={person.id} />
      </div>
    </div>
  )
}
