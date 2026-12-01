import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Shield,
  Loader2,
  Plus,
  Trash2,
  LogOut,
  RefreshCw,
  Lock,
  User,
} from 'lucide-react'
import { useHR } from '../context/HRContext'
import { api } from '../lib/api'
import { BrandLogo } from '../components/Logo'

interface HrRow {
  id: string
  username: string
  name: string
  created_at: string
}

export default function SuperAdmin() {
  const { session, login, logout } = useHR()
  const isSuper = session?.role === 'super_admin'

  // login state
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(false)

  // console state
  const [rows, setRows] = useState<HrRow[]>([])
  const [loadingRows, setLoadingRows] = useState(false)
  const [nu, setNu] = useState('')
  const [nn, setNn] = useState('')
  const [np, setNp] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  async function refresh() {
    setLoadingRows(true)
    try {
      setRows(await api.listHr())
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Failed to load')
    } finally {
      setLoadingRows(false)
    }
  }

  useEffect(() => {
    if (isSuper) refresh()
  }, [isSuper])

  async function doLogin(e: React.FormEvent) {
    e.preventDefault()
    setErr('')
    setLoading(true)
    const r = await login(username.trim(), password)
    setLoading(false)
    if (r.error) setErr(r.error)
    else if (r.role !== 'super_admin')
      setErr('These credentials are not a super-admin account.')
  }

  async function createHr(e: React.FormEvent) {
    e.preventDefault()
    setMsg('')
    if (!nu.trim() || np.length < 4) {
      setMsg('Username and a password (min 4 chars) are required.')
      return
    }
    setBusy(true)
    try {
      await api.createHr({
        username: nu.trim(),
        name: nn.trim() || nu.trim(),
        password: np,
      })
      setNu('')
      setNn('')
      setNp('')
      setMsg('HR account created.')
      await refresh()
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Failed to create')
    } finally {
      setBusy(false)
    }
  }

  async function removeHr(id: string) {
    try {
      await api.deleteHr(id)
      await refresh()
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Failed to delete')
    }
  }

  // ---- Super-admin login screen ----
  if (!isSuper) {
    return (
      <div
        className="grid min-h-[100dvh] place-items-center bg-ink-900 bg-cover bg-center bg-no-repeat p-6"
        style={{ backgroundImage: "url('/login-bg.png')" }}
      >
        <div className="pointer-events-none fixed inset-0 overflow-hidden">
          <div className="absolute inset-0 bg-ink-900/70" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink-900/80 via-transparent to-ink-900/40" />
          <div className="absolute -left-20 top-10 h-80 w-80 rounded-full bg-brand-600/25 blur-3xl" />
          <div className="absolute bottom-0 right-0 h-80 w-80 rounded-full bg-accent-500/20 blur-3xl" />
        </div>
        <motion.form
          onSubmit={doLogin}
          initial={{ opacity: 0, y: 24, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 220, damping: 24 }}
          className="ring-grad relative w-full max-w-sm rounded-[1.75rem] border border-white/10 bg-white/5 p-8 shadow-[0_40px_90px_-25px_rgba(0,0,0,0.8)] backdrop-blur-xl"
        >
          {/* sheen */}
          <div className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/70 to-transparent" />
          <div className="mb-6 flex items-center gap-2.5">
            <BrandLogo height={40} plate />
          </div>
          <div className="mb-1 flex items-center gap-2 text-brand-300">
            <Shield size={18} />
            <h1 className="bg-gradient-to-r from-brand-300 to-accent-300 bg-clip-text text-lg font-bold text-transparent">
              Super Admin
            </h1>
          </div>
          <p className="mb-5 text-xs text-slate-400">
            Restricted console · authorized access only
          </p>
          <div className="space-y-3">
            <div className="relative">
              <User
                size={18}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                className="input pl-10"
                placeholder="admin username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>
            <div className="relative">
              <Lock
                size={18}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="password"
                className="input pl-10"
                placeholder="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            {err && (
              <p className="rounded-lg bg-rose-500/15 px-3 py-2 text-sm font-medium text-rose-300">
                {err}
              </p>
            )}
            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full"
            >
              {loading ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                'Enter console'
              )}
            </button>
          </div>
        </motion.form>
      </div>
    )
  }

  // ---- Super-admin console ----
  return (
    <div className="min-h-[100dvh] bg-slate-100">
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
        <div className="flex items-center gap-3">
          <BrandLogo height={34} />
          <span className="chip bg-brand-50 text-brand-700">Super Admin</span>
        </div>
        <button onClick={logout} className="btn-ghost">
          <LogOut size={16} /> Sign out
        </button>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-8">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
          HR accounts
        </h1>
        <p className="mt-1 text-slate-500">
          Create the HR logins. HR then signs in to manage employees and
          interns.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-5">
          <form
            onSubmit={createHr}
            className="card-solid space-y-4 p-6 lg:col-span-2"
          >
            <div className="flex items-center gap-2 font-bold text-slate-900">
              <Plus size={18} className="text-brand-600" /> New HR account
            </div>
            <div>
              <label className="label">Username</label>
              <input
                className="input"
                value={nu}
                onChange={(e) => setNu(e.target.value)}
                placeholder="hr.anita"
              />
            </div>
            <div>
              <label className="label">Display name</label>
              <input
                className="input"
                value={nn}
                onChange={(e) => setNn(e.target.value)}
                placeholder="Anita (HR)"
              />
            </div>
            <div>
              <label className="label">Password</label>
              <input
                className="input"
                value={np}
                onChange={(e) => setNp(e.target.value)}
                placeholder="min 4 characters"
              />
            </div>
            {msg && <p className="text-sm font-medium text-slate-600">{msg}</p>}
            <button
              type="submit"
              disabled={busy}
              className="btn-primary w-full"
            >
              {busy ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                'Create HR login'
              )}
            </button>
          </form>

          <div className="lg:col-span-3">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-bold text-slate-900">
                Existing HR ({rows.length})
              </h2>
              <button
                onClick={refresh}
                className="btn-ghost px-3 py-1.5 text-xs"
              >
                <RefreshCw size={14} /> Refresh
              </button>
            </div>
            <div className="card-solid divide-y divide-slate-100">
              {loadingRows ? (
                <p className="p-6 text-sm text-slate-500">Loading…</p>
              ) : rows.length ? (
                rows.map((r) => (
                  <div key={r.id} className="flex items-center gap-4 px-5 py-4">
                    <div className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-brand-600 to-accent-500 text-sm font-bold uppercase text-white">
                      {(r.name || r.username).slice(0, 2)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-slate-900">
                        {r.name}
                      </p>
                      <p className="truncate text-sm text-slate-500">
                        {r.username}
                      </p>
                    </div>
                    <button
                      onClick={() => removeHr(r.id)}
                      className="grid h-9 w-9 place-items-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                      title="Remove"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))
              ) : (
                <p className="p-6 text-sm text-slate-500">
                  No HR accounts yet.
                </p>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
