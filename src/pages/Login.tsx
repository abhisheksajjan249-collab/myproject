import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowRight, Loader2, Lock, Mail, ShieldCheck, User, Shield } from 'lucide-react'
import { BrandLogo } from '../components/Logo'
import { useHR } from '../context/HRContext'

type Tab = 'hr' | 'employee'

const DEMO = {
  hr: { id: 'hr@codeorigin.ai', pw: 'admin123' },
  employee: { id: 'aarav.sharma@codeorigin.ai', pw: 'welcome123' },
}

export default function Login() {
  const { login } = useHR()
  const navigate = useNavigate()
  const [tab, setTab] = useState<Tab>('hr')
  const [id, setId] = useState(DEMO.hr.id)
  const [pw, setPw] = useState(DEMO.hr.pw)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  function switchTab(t: Tab) {
    setTab(t)
    setId(DEMO[t].id)
    setPw(DEMO[t].pw)
    setError('')
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    await new Promise((r) => setTimeout(r, 650))
    const err = login(tab, id, pw)
    setLoading(false)
    if (err) {
      setError(err)
      return
    }
    navigate(tab === 'hr' ? '/' : '/home', { replace: true })
  }

  return (
    <div className="relative grid min-h-[100dvh] lg:grid-cols-2">
      {/* Left: brand panel */}
      <div className="relative hidden overflow-hidden bg-ink-900 lg:block">
        <div className="absolute inset-0 bg-grid bg-[length:28px_28px] opacity-30" />
        <motion.div
          className="absolute -left-20 top-10 h-80 w-80 rounded-full bg-brand-600/40 blur-3xl"
          animate={{ y: [0, 30, 0] }}
          transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="absolute bottom-0 right-0 h-80 w-80 rounded-full bg-accent-500/30 blur-3xl"
          animate={{ y: [0, -25, 0] }}
          transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
        />
        <div className="relative flex h-full flex-col justify-between p-12">
          <BrandLogo height={48} plate />
          <div className="max-w-md">
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-4xl font-extrabold leading-tight text-white"
            >
              People operations,{' '}
              <span className="bg-gradient-to-r from-accent-300 to-brand-500 bg-clip-text text-transparent">
                reimagined.
              </span>
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="mt-4 text-slate-400"
            >
              HR manages every employee and intern — accounts, access and records —
              from one calm, fast console. Employees sign in to view their own
              profile.
            </motion.p>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="mt-8 flex flex-wrap gap-3"
            >
              {['Role-based access', 'HR-managed logins', 'Live stats', 'Secure'].map(
                (t) => (
                  <span
                    key={t}
                    className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-300"
                  >
                    {t}
                  </span>
                ),
              )}
            </motion.div>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck size={14} />
            CodeOrigin.AI © 2026 · Internal access only
          </div>
        </div>
      </div>

      {/* Right: form */}
      <div className="flex items-center justify-center bg-slate-50 p-6">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 220, damping: 22 }}
          className="w-full max-w-sm"
        >
          <div className="mb-8 lg:hidden">
            <BrandLogo height={52} />
          </div>

          <h2 className="text-2xl font-bold text-slate-900">Welcome back</h2>
          <p className="mt-1 text-sm text-slate-500">
            Choose how you want to sign in.
          </p>

          {/* Role tabs */}
          <div className="mt-6 grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1">
            {(
              [
                { k: 'hr', label: 'HR / Admin', icon: Shield },
                { k: 'employee', label: 'Employee', icon: User },
              ] as const
            ).map((t) => (
              <button
                key={t.k}
                type="button"
                onClick={() => switchTab(t.k)}
                className={`relative flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                  tab === t.k ? 'text-white' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                {tab === t.k && (
                  <motion.span
                    layoutId="tab-active"
                    className="absolute inset-0 rounded-xl bg-gradient-to-r from-brand-600 to-accent-500 shadow"
                    transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                  />
                )}
                <t.icon size={15} className="relative z-10" />
                <span className="relative z-10">{t.label}</span>
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="mt-6 space-y-4">
            <div>
              <label className="label">
                {tab === 'hr' ? 'Work email' : 'Username or email'}
              </label>
              <div className="relative">
                {tab === 'hr' ? (
                  <Mail size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                ) : (
                  <User size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                )}
                <input
                  className="input pl-10"
                  value={id}
                  onChange={(e) => setId(e.target.value)}
                  autoComplete="username"
                />
              </div>
            </div>

            <div>
              <label className="label">Password</label>
              <div className="relative">
                <Lock size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  className="input pl-10"
                  value={pw}
                  onChange={(e) => setPw(e.target.value)}
                  autoComplete="current-password"
                />
              </div>
            </div>

            <AnimatePresence>
              {error && (
                <motion.p
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="rounded-lg bg-rose-50 px-3 py-2 text-sm font-medium text-rose-600"
                >
                  {error}
                </motion.p>
              )}
            </AnimatePresence>

            <motion.button
              type="submit"
              disabled={loading}
              whileTap={{ scale: 0.98 }}
              className="btn-primary w-full"
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="animate-spin" /> Signing in…
                </>
              ) : (
                <>
                  Sign in as {tab === 'hr' ? 'HR' : 'employee'}{' '}
                  <ArrowRight size={18} />
                </>
              )}
            </motion.button>
          </form>

          <div className="mt-6 rounded-xl bg-brand-50 px-4 py-3 text-center text-xs leading-relaxed text-brand-700">
            Demo credentials are prefilled.{' '}
            {tab === 'hr'
              ? 'HR has full control.'
              : 'Employees see only their own profile.'}
          </div>
        </motion.div>
      </div>
    </div>
  )
}
