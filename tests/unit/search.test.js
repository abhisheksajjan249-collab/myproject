import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  validateFilters,
  heuristicParse,
  applyFilters,
  parseFilterJSON,
  SAFE_COLUMNS,
} from '../../api/_search.js'

const PEOPLE = [
  {
    id: 'E-1',
    role: 'employee',
    firstName: 'Aarav',
    lastName: 'Sharma',
    department: 'Engineering',
    position: 'Software Engineer',
    location: 'Bengaluru, IN',
    status: 'active',
    startDate: '2026-11-02',
  },
  {
    id: 'E-2',
    role: 'employee',
    firstName: 'Meera',
    lastName: 'Iyer',
    department: 'Design',
    position: 'Product Designer',
    location: 'Remote, IN',
    status: 'onboarding',
    startDate: '2026-10-05',
  },
  {
    id: 'I-1',
    role: 'intern',
    firstName: 'Nia',
    lastName: 'Rao',
    department: 'AI Research',
    position: 'ML Intern',
    location: 'Bengaluru, IN',
    status: 'active',
    startDate: '2026-11-20',
  },
]

test('validateFilters keeps only allowed fields and values', () => {
  const f = validateFilters({
    role: 'employee',
    status: 'active',
    department: 'engineering', // case-insensitive match
    position: '  Software Engineer  ',
    joinedMonth: '2026-11',
    // these must be dropped:
    dropTable: 'users',
    password: 'x',
    status2: 'nope',
    role_bad: 'admin',
  })
  assert.deepEqual(f, {
    role: 'employee',
    status: 'active',
    department: 'Engineering',
    position: 'Software Engineer',
    joinedMonth: '2026-11',
  })
})

test('validateFilters rejects invalid enum values', () => {
  assert.deepEqual(
    validateFilters({ role: 'superuser', status: 'vacationing' }),
    {},
  )
  assert.deepEqual(validateFilters({ department: 'Legal' }), {})
  assert.deepEqual(validateFilters({ joinedMonth: 'Nov 2026' }), {})
  assert.deepEqual(validateFilters(null), {})
  assert.deepEqual(validateFilters('select *'), {})
})

test('heuristicParse: department', () => {
  assert.deepEqual(heuristicParse('Show all employees in Engineering'), {
    role: 'employee',
    department: 'Engineering',
  })
  assert.deepEqual(
    heuristicParse('Show employees in the AI Research department'),
    {
      role: 'employee',
      department: 'AI Research',
    },
  )
})

test('heuristicParse: role and status', () => {
  assert.deepEqual(heuristicParse('Show all interns'), { role: 'intern' })
  assert.deepEqual(heuristicParse('Show employees with active status'), {
    role: 'employee',
    status: 'active',
  })
})

test('heuristicParse: designation', () => {
  const f = heuristicParse(
    'Find employees whose designation is Software Engineer',
  )
  assert.equal(f.position, 'software engineer')
  assert.equal(f.role, 'employee')
})

test('heuristicParse: joining month', () => {
  const f = heuristicParse('Find employees who joined in November 2026')
  assert.equal(f.joinedMonth, '2026-11')
})

test('heuristicParse: location', () => {
  const f = heuristicParse('Find employees working in Bengaluru')
  assert.equal(f.location, 'bengaluru')
  assert.equal(f.role, 'employee')
})

test('applyFilters: by department', () => {
  const r = applyFilters(PEOPLE, { department: 'Engineering' })
  assert.equal(r.length, 1)
  assert.equal(r[0].id, 'E-1')
})

test('applyFilters: by role (interns)', () => {
  const r = applyFilters(PEOPLE, { role: 'intern' })
  assert.deepEqual(
    r.map((p) => p.id),
    ['I-1'],
  )
})

test('applyFilters: by status', () => {
  const r = applyFilters(PEOPLE, { role: 'employee', status: 'active' })
  assert.deepEqual(
    r.map((p) => p.id),
    ['E-1'],
  )
})

test('applyFilters: by designation (contains, case-insensitive)', () => {
  const r = applyFilters(PEOPLE, { position: 'software engineer' })
  assert.deepEqual(
    r.map((p) => p.id),
    ['E-1'],
  )
})

test('applyFilters: by location (contains)', () => {
  const r = applyFilters(PEOPLE, { location: 'bengaluru' })
  assert.deepEqual(r.map((p) => p.id).sort(), ['E-1', 'I-1'])
})

test('applyFilters: by joining month (start_date)', () => {
  const r = applyFilters(PEOPLE, { joinedMonth: '2026-11' })
  assert.deepEqual(r.map((p) => p.id).sort(), ['E-1', 'I-1'])
})

test('applyFilters: empty filters returns everyone', () => {
  assert.equal(applyFilters(PEOPLE, {}).length, PEOPLE.length)
})

test('applyFilters: no match returns an empty list', () => {
  assert.deepEqual(applyFilters(PEOPLE, { name: 'nobody here' }), [])
})

test('search only exposes non-sensitive columns', () => {
  // The handler selects exactly SAFE_COLUMNS; these must never be included.
  assert.ok(!SAFE_COLUMNS.includes('password_hash'))
  assert.ok(!SAFE_COLUMNS.includes('username'))
  assert.ok(SAFE_COLUMNS.includes('first_name'))
})

test('parseFilterJSON tolerates code fences and prose', () => {
  assert.deepEqual(parseFilterJSON('```json\n{"role":"intern"}\n```'), {
    role: 'intern',
  })
  assert.deepEqual(
    parseFilterJSON('Here you go: {"department":"Design"} hope that helps'),
    {
      department: 'Design',
    },
  )
  assert.deepEqual(parseFilterJSON('not json at all'), {})
  assert.deepEqual(parseFilterJSON(''), {})
})
