import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { NewPerson, Person } from '../types'
import { randomColor, seedPeople } from '../data/mockData'

const STORAGE_KEY = 'codeorigin.hr.people.v1'
const AUTH_KEY = 'codeorigin.hr.auth.v1'

interface HRContextValue {
  people: Person[]
  addPerson: (data: NewPerson) => Person
  updatePerson: (id: string, data: Partial<Person>) => void
  removePerson: (id: string) => void
  getPerson: (id: string) => Person | undefined
  isAuthed: boolean
  login: (email: string) => void
  logout: () => void
  currentUser: string | null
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
  const [currentUser, setCurrentUser] = useState<string | null>(() =>
    localStorage.getItem(AUTH_KEY),
  )

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(people))
  }, [people])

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
      removePerson: (id) =>
        setPeople((prev) => prev.filter((p) => p.id !== id)),
      getPerson: (id) => people.find((p) => p.id === id),
      isAuthed: Boolean(currentUser),
      login: (email) => {
        localStorage.setItem(AUTH_KEY, email)
        setCurrentUser(email)
      },
      logout: () => {
        localStorage.removeItem(AUTH_KEY)
        setCurrentUser(null)
      },
      currentUser,
      resetData: () => setPeople(seedPeople),
    }
  }, [people, currentUser])

  return <HRContext.Provider value={value}>{children}</HRContext.Provider>
}

export function useHR() {
  const ctx = useContext(HRContext)
  if (!ctx) throw new Error('useHR must be used within HRProvider')
  return ctx
}
