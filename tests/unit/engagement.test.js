import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  daysUntil,
  nextOccurrence,
  upcomingCelebrations,
  probationTracking,
  pickCategory,
  FEEDBACK_CATEGORIES,
} from '../../api/_engagement.js'

const TODAY = '2026-12-01'

test('daysUntil counts whole days', () => {
  assert.equal(daysUntil(TODAY, '2026-12-08'), 7)
  assert.equal(daysUntil(TODAY, '2026-11-24'), -7)
  assert.equal(daysUntil(TODAY, 'bad'), null)
})

test('nextOccurrence rolls to next year when the day has passed', () => {
  // joined 2023-12-15 → next occurrence 2026-12-15, 3 years
  const a = nextOccurrence('2023-12-15', TODAY)
  assert.equal(a.date, '2026-12-15')
  assert.equal(a.daysUntil, 14)
  assert.equal(a.yearsSince, 3)

  // a date earlier in the year rolls to next year
  const b = nextOccurrence('2020-01-10', TODAY)
  assert.equal(b.date, '2027-01-10')
  assert.equal(b.yearsSince, 7)
})

test('nextOccurrence clamps Feb 29 in non-leap years', () => {
  // 2027 is not a leap year → Feb 29 clamps to Feb 28
  const occ = nextOccurrence('2000-02-29', '2027-01-01')
  assert.equal(occ.date, '2027-02-28')
})

test('upcomingCelebrations includes anniversaries and birthdays in window', () => {
  const people = [
    {
      id: 'E-1',
      firstName: 'A',
      lastName: 'One',
      role: 'employee',
      department: 'Eng',
      startDate: '2023-12-10',
      birthDate: '1996-12-05',
    },
    {
      id: 'E-2',
      firstName: 'B',
      lastName: 'Two',
      role: 'employee',
      department: 'Design',
      startDate: '2026-11-20',
    }, // 0-year anniversary → excluded
    {
      id: 'E-3',
      firstName: 'C',
      lastName: 'Three',
      role: 'employee',
      department: 'Eng',
      startDate: '2022-06-01',
    }, // far away → excluded
  ]
  const c = upcomingCelebrations(people, TODAY, 30)
  const kinds = c.map((x) => `${x.personId}:${x.type}`)
  assert.ok(kinds.includes('E-1:anniversary'))
  assert.ok(kinds.includes('E-1:birthday'))
  assert.ok(!kinds.includes('E-2:anniversary')) // joined this year
  assert.ok(!kinds.some((k) => k.startsWith('E-3'))) // June, out of window
  // sorted by soonest first (birthday Dec 5 before anniversary Dec 10)
  assert.equal(c[0].personId, 'E-1')
  assert.equal(c[0].type, 'birthday')
  const anniv = c.find((x) => x.type === 'anniversary')
  assert.equal(anniv.years, 3)
})

test('probationTracking flags employees and interns near completion', () => {
  const people = [
    {
      id: 'E-1',
      firstName: 'A',
      lastName: 'One',
      role: 'employee',
      department: 'Eng',
      startDate: '2026-06-10',
      status: 'active',
    }, // +6mo = 2026-12-10 (9 days)
    {
      id: 'E-2',
      firstName: 'B',
      lastName: 'Two',
      role: 'employee',
      department: 'Eng',
      startDate: '2026-01-01',
      status: 'active',
    }, // +6mo far past → excluded
    {
      id: 'I-1',
      firstName: 'C',
      lastName: 'Three',
      role: 'intern',
      department: 'AI',
      startDate: '2026-06-20',
      durationMonths: 6,
      status: 'active',
    }, // +6mo = 2026-12-20 (19 days)
    {
      id: 'I-2',
      firstName: 'D',
      lastName: 'Four',
      role: 'intern',
      department: 'AI',
      startDate: '2026-11-01',
      durationMonths: 12,
      status: 'active',
    }, // ends 2027-11 → excluded
  ]
  const items = probationTracking(people, TODAY, {
    probationMonths: 6,
    windowDays: 30,
    pastDays: 7,
  })
  const ids = items.map((i) => i.personId)
  assert.deepEqual(ids, ['E-1', 'I-1']) // sorted by daysUntil
  assert.equal(items[0].type, 'probation')
  assert.equal(items[0].endDate, '2026-12-10')
  assert.equal(items[1].type, 'internship')
  assert.equal(items[1].endDate, '2026-12-20')
})

test('pickCategory validates against the allow-list', () => {
  assert.equal(
    pickCategory('workplace', FEEDBACK_CATEGORIES, 'general'),
    'workplace',
  )
  assert.equal(
    pickCategory('hacking', FEEDBACK_CATEGORIES, 'general'),
    'general',
  )
  assert.equal(
    pickCategory(undefined, FEEDBACK_CATEGORIES, 'general'),
    'general',
  )
})
