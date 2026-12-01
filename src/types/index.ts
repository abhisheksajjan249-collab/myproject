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
  // login credentials (managed by HR). The API hashes the password server-side
  // and never returns it, so `password` is only set when creating/updating.
  username?: string
  password?: string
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

/** The signed-in user. */
export interface Session {
  role: 'super_admin' | 'hr' | 'employee'
  name: string
  personId?: string // set when role === 'employee'
}

export type LeaveType = 'casual' | 'sick' | 'vacation' | 'wfh' | 'unpaid'
export type LeaveStatus = 'approved' | 'pending' | 'rejected'

export interface Leave {
  id: string
  personId: string
  type: LeaveType
  from: string // ISO date (YYYY-MM-DD)
  to: string // ISO date (YYYY-MM-DD)
  reason: string
  status: LeaveStatus
  createdBy: 'hr' | 'employee'
  createdAt: string
}

export type NewLeave = Omit<Leave, 'id' | 'createdAt'>

export type AnnouncementTone = 'info' | 'success' | 'warning'

export interface Announcement {
  id: string
  title: string
  body: string
  tone: AnnouncementTone
  author: string
  createdAt: string
}

export type NewAnnouncement = Omit<Announcement, 'id' | 'createdAt' | 'author'>


