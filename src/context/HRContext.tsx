import {
  createContext,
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
import {
  randomColor,
  seedAnnouncements,
  seedLeaves,
  seedPeople,
} from '../data/mockData'

const STORAGE_KEY = 'codeorigin.hr.people.v2'
const SESSION_KEY = 'codeorigin.hr.session.v2'
const LEAVES_KEY = 'codeorigin.hr.leaves.v1'
const ANN_KEY = 'codeorigin.hr.ann.v1'

/** Built-in HR administrator account (demo only). */
export const HR_ACCOUNT = {
  email: 'hr@codeorigin.ai',
  password: 'admin123',
  name: 'HR Admin',
}

interface HRContextValue {
  people: Person[]
  addPerson: (data: NewPerson) => Person
  updatePerson: (id: string, data: Partial<Person>) => void
  setCredentials: (id: string, username: string, password: string) => void
  removePerson: (id: string) => void
  getPerson: (id: string) => Person | undefined
  leaves: Leave[]
  addLeave: (data: NewLeave) => Leave
  updateLeave: (id: string, data: Partial<Leave>) => void
  removeLeave: (id: string) => void
  announcements: Announcement[]
  addAnnouncement: (data: NewAnnouncement) => void
  removeAnnouncement: (id: string) => void
  session: Session | null
  isHR: boolean
  /** Returns an error string on failure, or null on success. */
  login: (role: 'hr' | 'employee', identifier: string, password: string) => string | null
  logout: () => void
  resetData: () => void
}

const HRContext = createContext<HRContextValue | null>(null)

function load(): Person[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw) as Person[]
  } catch {
    /* ignore */
  }
  return seedPeople
}

function loadSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (raw) return JSON.parse(raw) as Session
  } catch {
    /* ignore */
  }
  return null
}

function loadLeaves(): Leave[] {
  try {
    const raw = localStorage.getItem(LEAVES_KEY)
    if (raw) return JSON.parse(raw) as Leave[]
  } catch {
    /* ignore */
  }
  return seedLeaves
}

function nextLeaveId(leaves: Leave[]) {
  const nums = leaves
    .map((l) => parseInt(l.id.replace('L-', ''), 10))
    .filter((n) => !Number.isNaN(n))
  return `L-${(nums.length ? Math.max(...nums) : 5000) + 1}`
}

function loadAnnouncements(): Announcement[] {
  try {
    const raw = localStorage.getItem(ANN_KEY)
    if (raw) return JSON.parse(raw) as Announcement[]
  } catch {
    /* ignore */
  }
  return seedAnnouncements
}

function nextId(people: Person[], role: Person['role']) {
  const prefix = role === 'employee' ? 'E-' : 'I-'
  const base = role === 'employee' ? 1000 : 2000
  const nums = people
    .filter((p) => p.id.startsWith(prefix))
    .map((p) => parseInt(p.id.slice(prefix.length), 10))
    .filter((n) => !Number.isNaN(n))
  const max = nums.length ? Math.max(...nums) : base
  return `${prefix}${max + 1}`
}

export function HRProvider({ children }: { children: ReactNode }) {
  const [people, setPeople] = useState<Person[]>(load)
  const [session, setSession] = useState<Session | null>(loadSession)
  const [leaves, setLeaves] = useState<Leave[]>(loadLeaves)
  const [announcements, setAnnouncements] =
    useState<Announcement[]>(loadAnnouncements)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(people))
  }, [people])

  useEffect(() => {
    localStorage.setItem(LEAVES_KEY, JSON.stringify(leaves))
  }, [leaves])

  useEffect(() => {
    localStorage.setItem(ANN_KEY, JSON.stringify(announcements))
  }, [announcements])

  useEffect(() => {
    if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session))
    else localStorage.removeItem(SESSION_KEY)
  }, [session])

  const value = useMemo<HRContextValue>(() => {
    return {
      people,
      addPerson: (data) => {
        const person: Person = {
          ...data,
          id: nextId(people, data.role),
          avatarColor: randomColor(),
          createdAt: new Date().toISOString(),
        }
        setPeople((prev) => [person, ...prev])
        return person
      },
      updatePerson: (id, data) =>
        setPeople((prev) =>
          prev.map((p) => (p.id === id ? { ...p, ...data } : p)),
        ),
      setCredentials: (id, username, password) =>
        setPeople((prev) =>
          prev.map((p) => (p.id === id ? { ...p, username, password } : p)),
        ),
      removePerson: (id) =>
        setPeople((prev) => prev.filter((p) => p.id !== id)),
      getPerson: (id) => people.find((p) => p.id === id),
      leaves,
      addLeave: (data) => {
        const leave: Leave = {
          ...data,
          id: nextLeaveId(leaves),
          createdAt: new Date().toISOString(),
        }
        setLeaves((prev) => [leave, ...prev])
        return leave
      },
      updateLeave: (id, data) =>
        setLeaves((prev) =>
          prev.map((l) => (l.id === id ? { ...l, ...data } : l)),
        ),
      removeLeave: (id) => setLeaves((prev) => prev.filter((l) => l.id !== id)),
      announcements,
      addAnnouncement: (data) =>
        setAnnouncements((prev) => [
          {
            ...data,
            id: `A-${Date.now()}`,
            author: session?.name ?? 'HR Admin',
            createdAt: new Date().toISOString(),
          },
          ...prev,
        ]),
      removeAnnouncement: (id) =>
        setAnnouncements((prev) => prev.filter((a) => a.id !== id)),
      session,
      isHR: session?.role === 'hr',
      login: (role, identifier, password) => {
        const id = identifier.trim().toLowerCase()
        if (role === 'hr') {
          if (
            id === HR_ACCOUNT.email.toLowerCase() &&
            password === HR_ACCOUNT.password
          ) {
            setSession({ role: 'hr', name: HR_ACCOUNT.name, email: HR_ACCOUNT.email })
            return null
          }
          return 'Invalid HR email or password.'
        }
        // employee / intern login by username (or email) + password
        const match = people.find(
          (p) =>
            (p.username?.toLowerCase() === id ||
              p.email.toLowerCase() === id) &&
            p.password === password,
        )
        if (!match) return 'Invalid username or password.'
        setSession({
          role: 'employee',
          name: `${match.firstName} ${match.lastName}`,
          email: match.email,
          personId: match.id,
        })
        return null
      },
      logout: () => setSession(null),
      resetData: () => {
        setPeople(seedPeople)
        setLeaves(seedLeaves)
        setAnnouncements(seedAnnouncements)
      },
    }
  }, [people, session, leaves, announcements])

  return <HRContext.Provider value={value}>{children}</HRContext.Provider>
}

export function useHR() {
  const ctx = useContext(HRContext)
  if (!ctx) throw new Error('useHR must be used within HRProvider')
  return ctx
}
