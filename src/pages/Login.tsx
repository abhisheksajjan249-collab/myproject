import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowRight, Loader2, Lock, User, ShieldCheck } from 'lucide-react'
import { BrandLogo } from '../components/Logo'
import { useHR } from '../context/HRContext'

export default function Login() {
  const { login } = useHR()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    const r = await login(username.trim(), password)
    setLoading(false)
    if (r.error) {
      setError(r.error)
      return
    }
    navigate(
      r.role === 'employee' ? '/home' : r.role === 'super_admin' ? '/admin' : '/',
      { replace: true },
    )
  }

  const field = {
    hidden: { opacity: 0, y: 12 },
    show: (i: number) => ({
      opacity: 1,
      y: 0,
      transition: { delay: 0.15 + i * 0.08 },
    }),
  }

  return (
    <div className="relative grid min-h-[100dvh] place-items-center overflow-hidden bg-ink-900 p-4">
      {/* Animated aurora backdrop */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-grid bg-[length:30px_30px] opacity-30" />
        <div className="absolute -left-24 top-[-10%] h-96 w-96 rounded-full bg-brand-600/40 blur-[120px] [animation:aurora_18s_ease-in-out_infinite]" />
        <div className="absolute bottom-[-15%] right-[-10%] h-96 w-96 rounded-full bg-accent-500/30 blur-[120px] [animation:aurora2_22s_ease-in-out_infinite]" />
        <div className="absolute left-1/2 top-1/3 h-72 w-72 rounded-full bg-sky-500/15 blur-[120px] [animation:aurora_26s_ease-in-out_infinite]" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 28, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 220, damping: 24 }}
        className="relative w-full max-w-md rounded-3xl border border-white/60 bg-white/95 p-7 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.6)] backdrop-blur-xl sm:p-9"
      >
        <div className="flex flex-col items-center text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.05, type: 'spring', stiffness: 260, damping: 18 }}
          >
            <BrandLogo height={52} />
          </motion.div>
          <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-slate-900">
            Welcome back
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Sign in to your CodeOrigin.AI HR console.
          </p>
        </div>

        <form onSubmit={submit} className="mt-7 space-y-4">
          <motion.div variants={field} custom={0} initial="hidden" animate="show">
            <label className="label">Username</label>
            <div className="relative">
              <User size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                className="input pl-10"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                placeholder="username or email"
              />
            </div>
          </motion.div>

          <motion.div variants={field} custom={1} initial="hidden" animate="show">
            <label className="label">Password</label>
            <div className="relative">
              <Lock size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="password"
                className="input pl-10"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                placeholder="••••••••"
              />
            </div>
          </motion.div>

          <AnimatePresence>
            {error && (
              <motion.p
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="rounded-xl bg-rose-50 px-3 py-2 text-sm font-medium text-rose-600"
              >
                {error}
              </motion.p>
            )}
          </AnimatePresence>

          <motion.button
            variants={field}
            custom={2}
            initial="hidden"
            animate="show"
            type="submit"
            disabled={loading || !username.trim() || !password}
            whileTap={{ scale: 0.98 }}
            className="btn-primary w-full"
          >
            {loading ? (
              <>
                <Loader2 size={18} className="animate-spin" /> Signing in…
              </>
            ) : (
              <>
                Sign in <ArrowRight size={18} />
              </>
            )}
          </motion.button>
        </form>

        <div className="mt-6 flex items-center justify-center gap-1.5 text-xs text-slate-400">
          <ShieldCheck size={13} />
          Secure access · CodeOrigin.AI © 2026
        </div>
      </motion.div>
    </div>
  )
}
