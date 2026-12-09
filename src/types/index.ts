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
  birthDate?: string // ISO date (optional, employee-managed)
  avatarColor: string
  photoUrl?: string // Vercel Blob url (private); displayed via a signed read URL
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

export type DayPortion = 'full' | 'first_half' | 'second_half'

export interface Leave {
  id: string
  personId: string
  type: LeaveType
  from: string // ISO date (YYYY-MM-DD)
  to: string // ISO date (YYYY-MM-DD)
  reason: string
  status: LeaveStatus
  dayPortion?: DayPortion // half-day applies to single-day leaves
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

// ── AI HR Intelligence ──────────────────────────────────────────────────────

export interface DailyStats {
  date: string
  totalPeople: number
  totalEmployees: number
  activeEmployees: number
  totalInterns: number
  newThisMonth: number
  onLeaveToday: { personId: string; name: string; type: LeaveType }[]
  onLeaveTodayCount: number
  pendingLeaves: number
  approvedLeaves: number
  rejectedLeaves: number
  byDepartment: Record<string, number>
  topDepartment: string | null
}

export interface PendingInsights {
  total: number
  byType: Record<string, number>
  byDepartment: Record<string, number>
  longWaiting: {
    id: string
    personId: string
    name: string
    type: LeaveType
    from: string
    to: string
    waitingDays: number
  }[]
  longWaitingCount: number
  overlaps: {
    a: { id: string; name: string }
    b: { id: string; name: string }
    from: string
    to: string
  }[]
  overlapCount: number
}

export interface MonthlyReport {
  month: string
  totalEmployees: number
  totalInterns: number
  newRegistrations: number
  newEmployees: number
  newInterns: number
  byDepartment: Record<string, number>
  byStatus: Record<string, number>
  leavesCreated: number
  leavesByType: Record<string, number>
  approvedLeaves: number
  rejectedLeaves: number
  pendingLeaves: number
}

export interface InsightsResponse<S> {
  type: string
  stats: S
  ai: string | null
  aiError: string | null
  generatedAt: string
}

export interface SearchFilters {
  role?: Role
  department?: Department
  status?: Status
  location?: string
  position?: string
  name?: string
  joinedMonth?: string
}

export interface SearchResult {
  id: string
  role: Role
  firstName: string
  lastName: string
  email: string
  phone: string
  department: string
  position: string
  location: string
  status: Status
  startDate: string
  avatarColor: string
  createdAt: string
}

export interface SearchResponse {
  query: string
  source: 'ai' | 'heuristic'
  filters: SearchFilters
  count: number
  results: SearchResult[]
}

// ── Engagement / celebrations / recognition / feedback / tasks ──────────────

export type FeedbackCategory = 'general' | 'workplace' | 'team' | 'suggestion'
export type FeedbackStatus = 'new' | 'reviewing' | 'resolved'

export interface Feedback {
  id: string
  anonymous: boolean
  authorId?: string
  authorName: string
  category: FeedbackCategory
  message: string
  status: FeedbackStatus
  hrResponse: string
  createdAt: string
}

export type RecognitionCategory =
  'teamwork' | 'innovation' | 'project' | 'leadership' | 'contribution'

export interface Recognition {
  id: string
  personId: string
  category: RecognitionCategory
  message: string
  givenBy: string
  createdAt: string
}

export type TaskPriority = 'low' | 'medium' | 'high'
export type TaskStatus = 'pending' | 'completed'

export interface HrTask {
  id: string
  title: string
  description: string
  assignee: string
  relatedPersonId?: string
  dueDate: string
  priority: TaskPriority
  status: TaskStatus
  createdBy: string
  createdAt: string
}

export interface Celebration {
  type: 'anniversary' | 'birthday'
  personId: string
  name: string
  role: Role
  department: string
  date: string
  daysUntil: number
  years?: number
}

export interface TrackingItem {
  type: 'probation' | 'internship'
  personId: string
  name: string
  department: string
  startDate: string
  endDate: string
  daysUntil: number
  status: string
}

// Monthly, role-based leave standing (employees 2/mo, interns 1/mo; no carry-forward)
export interface LeaveBalanceResponse {
  personId: string
  month: string // 'YYYY-MM'
  role: Role
  entitled: number
  used: number
  remaining: number
  absent: number
  byType: Record<string, number>
}

export interface Holiday {
  id: string
  date: string
  name: string
}

export type NotificationType =
  | 'leave_approved'
  | 'leave_rejected'
  | 'leave_requested'
  | 'recognition'
  | 'announcement'

export interface AppNotification {
  id: string
  type: NotificationType
  title: string
  body: string
  link: string
  read: boolean
  createdAt: string
}

export interface EmployeeDocument {
  id: string
  personId: string
  category: string
  filename: string
  pathname: string
  url: string
  contentType: string
  size: number
  uploadedBy: string
  createdAt: string
}

export interface EngagementResponse {
  today: string
  windowDays: number
  celebrations: Celebration[]
  tracking: TrackingItem[]
  recentRegistrations: {
    id: string
    name: string
    role: Role
    department: string
    createdAt: string
  }[]
  onLeaveToday: number
  feedbackSummary: {
    total: number
    new: number
    reviewing: number
    resolved: number
  }
  tasksSummary: {
    total: number
    pending: number
    completed: number
    overdue: number
  }
  generatedAt: string
}
