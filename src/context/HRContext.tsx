import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { NewPerson, Person, Session } from '../types'
import { randomColor, seedPeople } from '../data/mockData'

const STORAGE_KEY = 'codeorigin.hr.people.v2'
const SESSION_KEY = 'codeorigin.hr.session.v2'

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

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(people))
  }, [people])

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
      resetData: () => setPeople(seedPeople),
    }
  }, [people, session])

  return <HRContext.Provider value={value}>{children}</HRContext.Provider>
}

export function useHR() {
  const ctx = useContext(HRContext)
  if (!ctx) throw new Error('useHR must be used within HRProvider')
  return ctx
}
