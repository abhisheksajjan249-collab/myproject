export type Role = 'employee' | 'intern'

export type Status = 'active' | 'onboarding' | 'on_leave' | 'completed'

export type Department =
  | 'Engineering'
  | 'AI Research'
  | 'Product'
  | 'Design'
  | 'Marketing'
  | 'Human Resources'
  | 'Operations'
  | 'Sales'

export interface Person {
  id: string
  role: Role
  firstName: string
  lastName: string
  email: string
  phone: string
  department: Department
  position: string
  location: string
  status: Status
  startDate: string // ISO date
  avatarColor: string
  // login credentials (managed by HR). Demo only — a real backend must hash.
  username: string
  password: string
  // employee-only
  employmentType?: 'full_time' | 'part_time' | 'contract'
  salary?: number
  manager?: string
  // intern-only
  mentor?: string
  durationMonths?: number
  stipend?: number
  university?: string
  createdAt: string
}

export type NewPerson = Omit<Person, 'id' | 'createdAt' | 'avatarColor'>

/** The signed-in user. HR is an admin; an employee only sees themselves. */
export interface Session {
  role: 'hr' | 'employee'
  name: string
  email: string
  personId?: string // set when role === 'employee'
}
