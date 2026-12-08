import { Link, useNavigate, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowLeft,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Briefcase,
  Building2,
  Trash2,
  GraduationCap,
  UserCog,
  Wallet,
  KeyRound,
  RefreshCw,
} from 'lucide-react'
import { useState } from 'react'
import { useHR } from '../context/HRContext'
import ProfilePhoto from '../components/files/ProfilePhoto'
import DocumentsPanel from '../components/files/DocumentsPanel'
import StatusBadge from '../components/StatusBadge'
import LeaveBalanceCard from '../components/leave/LeaveBalanceCard'
import { formatDate, formatINR, tenure } from '../lib/format'
import type { Status } from '../types'

function genPassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'
  return Array.from(
    { length: 10 },
    () => chars[Math.floor(Math.random() * chars.length)],
  ).join('')
}

export default function PersonDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { getPerson, updatePerson, removePerson, setCredentials } = useHR()
  const [confirm, setConfirm] = useState(false)
  const [editCreds, setEditCreds] = useState(false)
  const [uName, setUName] = useState('')
  const [pwd, setPwd] = useState('')
  const person = id ? getPerson(id) : undefined

  if (!person) {
    return (
      <div className="card grid place-items-center gap-3 p-16 text-center">
        <p className="font-semibold text-slate-700">Person not found</p>
        <Link to="/employees" className="btn-soft">
          Back to directory
        </Link>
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
          {
            icon: UserCog,
            label: 'Reporting manager',
            value: person.manager || '—',
          },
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
          {
            icon: Wallet,
            label: 'Monthly stipend',
            value: formatINR(person.stipend),
          },
        ]

  function handleDelete() {
    removePerson(person!.id)
    navigate(person!.role === 'employee' ? '/employees' : '/interns')
  }

  function startEditCreds() {
    setUName(person!.username || person!.email)
    setPwd(person!.password || '')
    setEditCreds(true)
  }

  function saveCreds() {
    setCredentials(person!.id, uName.trim() || person!.email, pwd)
    setEditCreds(false)
  }

  return (
    <div className="mx-auto max-w-4xl">
      <button
        onClick={() => navigate(-1)}
        className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-slate-800"
      >
        <ArrowLeft size={16} /> Back
      </button>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="card overflow-hidden"
      >
        {/* Slim brand accent strip — no large empty banner */}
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

          {/* Status quick-switch */}
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Update status:
            </span>
            {(
              ['active', 'onboarding', 'on_leave', 'completed'] as Status[]
            ).map((s) => (
              <button
                key={s}
                onClick={() => updatePerson(person.id, { status: s })}
                className={`chip transition ${
                  person.status === s
                    ? 'bg-brand-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {s.replace('_', ' ')}
              </button>
            ))}
          </div>

          <div className="mt-6 grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
            {[...info, ...extra].map((item, i) => (
              <motion.div
                key={item.label + i}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.05 * i }}
                className="flex items-start gap-3"
              >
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
              </motion.div>
            ))}
          </div>

          {/* Login access — HR controls the person's credentials */}
          <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                <KeyRound size={16} /> Login access
              </div>
              {!editCreds && (
                <button
                  onClick={startEditCreds}
                  className="btn-soft px-3 py-1.5 text-xs"
                >
                  Reset / edit
                </button>
              )}
            </div>

            {editCreds ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="label">Username</label>
                  <input
                    className="input"
                    value={uName}
                    onChange={(e) => setUName(e.target.value)}
                  />
                </div>
                <div>
                  <label className="label">Password</label>
                  <div className="flex gap-2">
                    <input
                      className="input"
                      value={pwd}
                      onChange={(e) => setPwd(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => setPwd(genPassword())}
                      className="btn-ghost shrink-0 px-3"
                      title="Generate password"
                    >
                      <RefreshCw size={16} />
                    </button>
                  </div>
                </div>
                <div className="flex justify-end gap-2 sm:col-span-2">
                  <button
                    onClick={() => setEditCreds(false)}
                    className="btn-ghost"
                  >
                    Cancel
                  </button>
                  <button onClick={saveCreds} className="btn-primary">
                    Save credentials
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                <div>
                  <p className="label">Username</p>
                  <p className="break-all font-medium text-slate-800">
                    {person.username || '—'}
                  </p>
                </div>
                <div>
                  <p className="label">Password</p>
                  <p className="font-medium text-slate-500">
                    Hidden for security — use “Reset / edit” to set a new one.
                  </p>
                </div>
              </div>
            )}
            <p className="mt-3 text-xs text-slate-400">
              The {person.role} signs in from the <b>Employee</b> tab with
              these. Passwords are stored hashed on the server and never shown
              here.
            </p>
          </div>

          <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-5">
            <p className="text-sm text-slate-400">
              {tenure(person.startDate)} with CodeOrigin.AI
            </p>
            {confirm ? (
              <div className="flex items-center gap-2">
                <span className="text-sm text-slate-500">Are you sure?</span>
                <button
                  onClick={handleDelete}
                  className="btn bg-rose-600 text-white hover:bg-rose-500"
                >
                  Yes, remove
                </button>
                <button onClick={() => setConfirm(false)} className="btn-ghost">
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirm(true)}
                className="btn bg-rose-50 text-rose-600 hover:bg-rose-100"
              >
                <Trash2 size={16} /> Remove
              </button>
            )}
          </div>
        </div>
      </motion.div>

      {/* Leave balance — HR can view and adjust the annual entitlement */}
      <div className="mt-6">
        <LeaveBalanceCard personId={person.id} editable />
      </div>

      {/* Documents — HR uploads/removes; the employee can view their own */}
      <div className="mt-6">
        <DocumentsPanel personId={person.id} canManage />
      </div>
    </div>
  )
}
