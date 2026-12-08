// Typed client for the backend API. Attaches the auth token and parses errors.
import type {
  InsightsResponse,
  SearchResponse,
  Feedback,
  Recognition,
  HrTask,
  EngagementResponse,
  LeaveBalanceResponse,
  Holiday,
  EmployeeDocument,
} from '../types'

const TOKEN_LS = 'co.hr.token.v1'

export function getToken() {
  return localStorage.getItem(TOKEN_LS) || ''
}
export function setToken(t: string) {
  if (t) localStorage.setItem(TOKEN_LS, t)
  else localStorage.removeItem(TOKEN_LS)
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
): Promise<T> {
  let res: Response
  try {
    res = await fetch(path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new Error('Cannot reach the server. Check your connection.')
  }
  const text = await res.text()
  let data: unknown = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    /* non-JSON */
  }
  if (!res.ok) {
    const msg =
      (data as { error?: string })?.error || `Request failed (${res.status})`
    throw new Error(msg)
  }
  return data as T
}

export const api = {
  login: (username: string, password: string) =>
    request<{
      token: string
      user: { id: string; role: string; name: string; username: string }
    }>('POST', '/api/auth/login', { username, password }),
  me: () =>
    request<{ user: { id: string; role: string; name: string } }>(
      'GET',
      '/api/auth/me',
    ),

  people: () => request<unknown[]>('GET', '/api/people'),
  createPerson: (d: unknown) =>
    request<{ id: string }>('POST', '/api/people', d),
  updatePerson: (id: string, d: unknown) =>
    request('PATCH', `/api/people?id=${encodeURIComponent(id)}`, d),
  deletePerson: (id: string) =>
    request('DELETE', `/api/people?id=${encodeURIComponent(id)}`),

  leaves: () => request<unknown[]>('GET', '/api/leaves'),
  createLeave: (d: unknown) =>
    request<{ id: string; personId: string }>('POST', '/api/leaves', d),
  updateLeave: (id: string, d: unknown) =>
    request('PATCH', `/api/leaves?id=${encodeURIComponent(id)}`, d),
  deleteLeave: (id: string) =>
    request('DELETE', `/api/leaves?id=${encodeURIComponent(id)}`),

  anns: () => request<unknown[]>('GET', '/api/announcements'),
  createAnn: (d: unknown) => request('POST', '/api/announcements', d),
  deleteAnn: (id: string) =>
    request('DELETE', `/api/announcements?id=${encodeURIComponent(id)}`),

  listHr: () =>
    request<
      { id: string; username: string; name: string; created_at: string }[]
    >('GET', '/api/admin/hr'),
  createHr: (d: { username: string; name: string; password: string }) =>
    request('POST', '/api/admin/hr', d),
  deleteHr: (id: string) =>
    request('DELETE', `/api/admin/hr?id=${encodeURIComponent(id)}`),

  // AI HR Intelligence
  insights: <S>(type: 'daily' | 'pending' | 'monthly', month?: string) =>
    request<InsightsResponse<S>>(
      'GET',
      `/api/insights?type=${type}${month ? `&month=${encodeURIComponent(month)}` : ''}`,
    ),
  search: (query: string) =>
    request<SearchResponse>('POST', '/api/search', { query }),

  // Engagement dashboard aggregate
  engagement: (windowDays?: number) =>
    request<EngagementResponse>(
      'GET',
      `/api/engagement${windowDays ? `?window=${windowDays}` : ''}`,
    ),

  // Feedback, recognition and tasks are served by the `engagement` function
  // (via ?resource=...) so the project stays under Vercel's serverless limit.
  feedback: () =>
    request<Feedback[]>('GET', '/api/engagement?resource=feedback'),
  submitFeedback: (d: {
    category: string
    message: string
    anonymous: boolean
  }) => request<Feedback>('POST', '/api/engagement?resource=feedback', d),
  updateFeedback: (id: string, d: { status?: string; hrResponse?: string }) =>
    request<Feedback>(
      'PATCH',
      `/api/engagement?resource=feedback&id=${encodeURIComponent(id)}`,
      d,
    ),

  // Recognition
  recognitions: (mine?: boolean) =>
    request<Recognition[]>(
      'GET',
      `/api/engagement?resource=recognitions${mine ? '&mine=1' : ''}`,
    ),
  createRecognition: (d: {
    personId: string
    category: string
    message: string
  }) =>
    request<Recognition>('POST', '/api/engagement?resource=recognitions', d),
  deleteRecognition: (id: string) =>
    request(
      'DELETE',
      `/api/engagement?resource=recognitions&id=${encodeURIComponent(id)}`,
    ),

  // HR tasks & reminders
  tasks: () => request<HrTask[]>('GET', '/api/engagement?resource=tasks'),
  createTask: (d: Partial<HrTask>) =>
    request<HrTask>('POST', '/api/engagement?resource=tasks', d),
  updateTask: (id: string, d: Partial<HrTask>) =>
    request<HrTask>(
      'PATCH',
      `/api/engagement?resource=tasks&id=${encodeURIComponent(id)}`,
      d,
    ),
  deleteTask: (id: string) =>
    request(
      'DELETE',
      `/api/engagement?resource=tasks&id=${encodeURIComponent(id)}`,
    ),

  // Leave balance & holidays (Module 1) — via the hrms dispatcher
  leaveBalances: (personId?: string, year?: number) =>
    request<LeaveBalanceResponse>(
      'GET',
      `/api/hrms?resource=leave-balances${
        personId ? `&personId=${encodeURIComponent(personId)}` : ''
      }${year ? `&year=${year}` : ''}`,
    ),
  setEntitlement: (d: {
    personId: string
    year?: number
    type: string
    entitled: number
  }) => request('POST', '/api/hrms?resource=leave-balances', d),
  holidays: (year?: number) =>
    request<Holiday[]>(
      'GET',
      `/api/hrms?resource=holidays${year ? `&year=${year}` : ''}`,
    ),
  addHoliday: (d: { date: string; name: string }) =>
    request<Holiday>('POST', '/api/hrms?resource=holidays', d),
  deleteHoliday: (id: string) =>
    request(
      'DELETE',
      `/api/hrms?resource=holidays&id=${encodeURIComponent(id)}`,
    ),

  // Documents & photos (files in Vercel Blob)
  documents: (personId?: string) =>
    request<EmployeeDocument[]>(
      'GET',
      `/api/hrms?resource=documents${
        personId ? `&personId=${encodeURIComponent(personId)}` : ''
      }`,
    ),
  saveDocument: (d: {
    personId: string
    category: string
    filename: string
    pathname: string
    url: string
    contentType: string
    size: number
  }) => request<EmployeeDocument>('POST', '/api/hrms?resource=documents', d),
  deleteDocument: (id: string) =>
    request(
      'DELETE',
      `/api/hrms?resource=documents&id=${encodeURIComponent(id)}`,
    ),
  documentUrl: (id: string) =>
    request<{ url: string | null }>(
      'GET',
      `/api/hrms?resource=document-url&id=${encodeURIComponent(id)}`,
    ),
  setPhoto: (d: {
    personId?: string
    url: string
    pathname: string
    contentType: string
    size: number
  }) => request('POST', '/api/hrms?resource=photo', d),
  photoUrl: (personId?: string) =>
    request<{ url: string | null }>(
      'GET',
      `/api/hrms?resource=photo-url${
        personId ? `&personId=${encodeURIComponent(personId)}` : ''
      }`,
    ),
}
