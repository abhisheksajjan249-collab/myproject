import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useSpring,
  useTransform,
} from 'framer-motion'
import {
  ArrowRight,
  Loader2,
  Lock,
  User,
  ShieldCheck,
  Sparkles,
  Users,
  CalendarDays,
} from 'lucide-react'
import { BrandLogo } from '../components/Logo'
import { useHR } from '../context/HRContext'

export default function Login() {
  const { login } = useHR()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Pointer-driven 3D tilt for the card (desktop only; touch has no hover).
  const mx = useMotionValue(0)
  const my = useMotionValue(0)
  const rotX = useSpring(useTransform(my, [-0.5, 0.5], [8, -8]), {
    stiffness: 150,
    damping: 18,
  })
  const rotY = useSpring(useTransform(mx, [-0.5, 0.5], [-8, 8]), {
    stiffness: 150,
    damping: 18,
  })
  function onMove(e: React.MouseEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect()
    mx.set((e.clientX - r.left) / r.width - 0.5)
    my.set((e.clientY - r.top) / r.height - 0.5)
  }
  function onLeave() {
    mx.set(0)
    my.set(0)
  }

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
      r.role === 'employee'
        ? '/home'
        : r.role === 'super_admin'
          ? '/admin'
          : '/',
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
    <div
      className="relative min-h-[100dvh] overflow-hidden bg-ink-900 bg-cover bg-center bg-no-repeat text-white"
      style={{ backgroundImage: "url('/login-bg.png')" }}
    >
      {/* Readability overlays over the photo (keeps the warm centre glowing
          while darkening the brand text + card areas on the sides). */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-ink-900/90 via-ink-900/45 to-ink-900/90" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink-900/85 via-transparent to-ink-900/35" />
      {/* subtle brand glow to tie it into the theme */}
      <div className="pointer-events-none absolute -left-24 top-[-10%] h-[26rem] w-[26rem] rounded-full bg-brand-600/20 blur-[130px] [animation:aurora_20s_ease-in-out_infinite]" />

      <div className="relative mx-auto grid min-h-[100dvh] w-full max-w-6xl grid-cols-1 items-center gap-8 px-5 py-10 lg:grid-cols-2 lg:gap-16 lg:px-10">
        {/* ── Brand showcase (desktop) ── */}
        <motion.div
          initial={{ opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="hidden flex-col justify-center lg:flex"
        >
          <BrandLogo height={46} plate />
          <h1 className="mt-8 text-5xl font-extrabold leading-[1.05] tracking-tight">
            The HR console
            <br />
            built for{' '}
            <span className="bg-gradient-to-r from-brand-400 via-accent-400 to-amber-300 bg-clip-text text-transparent">
              2026
            </span>
          </h1>
          <p className="mt-5 max-w-md text-lg text-slate-300">
            Manage your people, leave and announcements — with live insights
            from CodeOrigin Intelligence.
          </p>

          <div className="mt-9 flex flex-wrap gap-3">
            {[
              { icon: Users, label: 'People & interns' },
              { icon: CalendarDays, label: 'Leave management' },
              { icon: Sparkles, label: 'AI intelligence' },
            ].map((f, i) => (
              <motion.div
                key={f.label}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 + i * 0.1 }}
                className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-2.5 backdrop-blur"
              >
                <f.icon size={16} className="text-brand-300" />
                <span className="text-sm font-medium text-slate-200">
                  {f.label}
                </span>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* ── Login card ── */}
        <div className="perspist flex justify-center">
          <motion.div
            onMouseMove={onMove}
            onMouseLeave={onLeave}
            style={{
              rotateX: rotX,
              rotateY: rotY,
              transformStyle: 'preserve-3d',
            }}
            initial={{ opacity: 0, y: 28, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 220, damping: 24 }}
            className="ring-grad relative w-full max-w-md rounded-[1.75rem] border border-white/60 bg-white/95 p-7 text-slate-800 shadow-[0_40px_90px_-25px_rgba(0,0,0,0.75)] backdrop-blur-xl sm:p-9"
          >
            {/* sheen */}
            <div className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white to-transparent" />

            <div
              className="flex flex-col items-center text-center"
              style={{ transform: 'translateZ(40px)' }}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{
                  delay: 0.05,
                  type: 'spring',
                  stiffness: 260,
                  damping: 18,
                }}
              >
                <BrandLogo height={52} />
              </motion.div>
              <h2 className="mt-5 text-2xl font-extrabold tracking-tight text-slate-900">
                Welcome back
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Sign in to your CodeOrigin.AI HR console.
              </p>
            </div>

            <form
              onSubmit={submit}
              className="mt-7 space-y-4"
              style={{ transform: 'translateZ(30px)' }}
            >
              <motion.div
                variants={field}
                custom={0}
                initial="hidden"
                animate="show"
              >
                <label className="label">Username</label>
                <div className="relative">
                  <User
                    size={18}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    className="input pl-10"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    autoComplete="username"
                    placeholder="username or email"
                  />
                </div>
              </motion.div>

              <motion.div
                variants={field}
                custom={1}
                initial="hidden"
                animate="show"
              >
                <label className="label">Password</label>
                <div className="relative">
                  <Lock
                    size={18}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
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
      </div>
    </div>
  )
}
