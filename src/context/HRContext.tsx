import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type {
  Announcement,
  Leave,
  NewAnnouncement,
  NewLeave,
  NewPerson,
  Person,
  Session,
} from '../types'
import { api, getToken, setToken } from '../lib/api'

interface HRContextValue {
  people: Person[]
  leaves: Leave[]
  announcements: Announcement[]
  loading: boolean
  session: Session | null
  isHR: boolean
  getPerson: (id: string) => Person | undefined
  login: (username: string, password: string) => Promise<{ error?: string; role?: string }>
  logout: () => void
  reload: () => Promise<void>
  resetData: () => Promise<void>
  addPerson: (data: NewPerson) => Promise<Person>
  updatePerson: (id: string, data: Partial<Person>) => Promise<void>
  setCredentials: (id: string, username: string, password: string) => Promise<void>
  removePerson: (id: string) => Promise<void>
  addLeave: (data: NewLeave) => Promise<Leave>
  updateLeave: (id: string, data: Partial<Leave>) => Promise<void>
  removeLeave: (id: string) => Promise<void>
  addAnnouncement: (data: NewAnnouncement) => Promise<void>
  removeAnnouncement: (id: string) => Promise<void>
}

const HRContext = createContext<HRContextValue | null>(null)

function toSession(user: { id: string; role: string; name: string }): Session {
  return {
    role: user.role as Session['role'],
    name: user.name,
    personId: user.role === 'employee' ? user.id : undefined,
  }
}

export function HRProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [people, setPeople] = useState<Person[]>([])
  const [leaves, setLeaves] = useState<Leave[]>([])
  const [announcements, setAnnouncements] = useState<Announcement[]>([])
  const [loading, setLoading] = useState(true)

  const loadAll = useCallback(async () => {
    const [p, l, a] = await Promise.all([api.people(), api.leaves(), api.anns()])
    setPeople(p as Person[])
    setLeaves(l as Leave[])
    setAnnouncements(a as Announcement[])
  }, [])

  useEffect(() => {
    ;(async () => {
      if (getToken()) {
        try {
          const { user } = await api.me()
          setSession(toSession(user))
          await loadAll()
        } catch {
          setToken('')
          setSession(null)
        }
      }
      setLoading(false)
    })()
  }, [loadAll])

  const value = useMemo<HRContextValue>(
    () => ({
      people,
      leaves,
      announcements,
      loading,
      session,
      isHR: session?.role === 'hr',
      getPerson: (id) => people.find((p) => p.id === id),
      login: async (username, password) => {
        try {
          const { token, user } = await api.login(username, password)
          setToken(token)
          setSession(toSession(user))
          // super admins manage HR only; others load the HR/employee data
          if (user.role !== 'super_admin') await loadAll()
          return { role: user.role }
        } catch (e) {
          return { error: e instanceof Error ? e.message : 'Login failed' }
        }
      },
      logout: () => {
        setToken('')
        setSession(null)
        setPeople([])
        setLeaves([])
        setAnnouncements([])
      },
      reload: loadAll,
      resetData: loadAll,
      addPerson: async (data) => {
        const p = (await api.createPerson(data)) as unknown as Person
        await loadAll()
        return p
      },
      updatePerson: async (id, data) => {
        await api.updatePerson(id, data)
        await loadAll()
      },
      setCredentials: async (id, username, password) => {
        await api.updatePerson(id, { username, password })
        await loadAll()
      },
      removePerson: async (id) => {
        await api.deletePerson(id)
        await loadAll()
      },
      addLeave: async (data) => {
        const l = (await api.createLeave(data)) as unknown as Leave
        await loadAll()
        return l
      },
      updateLeave: async (id, data) => {
        await api.updateLeave(id, data)
        await loadAll()
      },
      removeLeave: async (id) => {
        await api.deleteLeave(id)
        await loadAll()
      },
      addAnnouncement: async (data) => {
        await api.createAnn(data)
        await loadAll()
      },
      removeAnnouncement: async (id) => {
        await api.deleteAnn(id)
        await loadAll()
      },
    }),
    [people, leaves, announcements, loading, session, loadAll],
  )

  return <HRContext.Provider value={value}>{children}</HRContext.Provider>
}

export function useHR() {
  const ctx = useContext(HRContext)
  if (!ctx) throw new Error('useHR must be used within HRProvider')
  return ctx
}
