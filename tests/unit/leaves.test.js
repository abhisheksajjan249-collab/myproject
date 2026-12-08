import { test } from 'node:test'
import assert from 'node:assert/strict'
import { visibleLeavesForEmployee } from '../../api/_leavevis.js'

const leaves = [
  {
    id: 'L-1',
    personId: 'E-1',
    type: 'casual',
    from: '2026-12-02',
    to: '2026-12-02',
    reason: 'personal',
    status: 'approved',
  },
  {
    id: 'L-2',
    personId: 'E-1',
    type: 'sick',
    from: '2026-12-10',
    to: '2026-12-11',
    reason: 'flu',
    status: 'pending',
  },
  {
    id: 'L-3',
    personId: 'E-2',
    type: 'vacation',
    from: '2026-12-02',
    to: '2026-12-05',
    reason: 'trip to Goa',
    status: 'approved',
  },
  {
    id: 'L-4',
    personId: 'E-2',
    type: 'casual',
    from: '2026-12-20',
    to: '2026-12-20',
    reason: 'errand',
    status: 'pending',
  },
  {
    id: 'L-5',
    personId: 'E-3',
    type: 'casual',
    from: '2026-12-01',
    to: '2026-12-01',
    reason: 'x',
    status: 'rejected',
  },
]

test('employee sees all of their OWN leaves with full detail', () => {
  const v = visibleLeavesForEmployee(leaves, 'E-1')
  const mine = v.filter((l) => l.personId === 'E-1')
  assert.equal(mine.length, 2) // L-1 approved + L-2 pending
  assert.equal(mine.find((l) => l.id === 'L-2').reason, 'flu') // own reason kept
})

test("employee sees others' APPROVED leaves but NOT their reason", () => {
  const v = visibleLeavesForEmployee(leaves, 'E-1')
  const other = v.find((l) => l.id === 'L-3')
  assert.ok(
    other,
    'approved leave of another person is visible (for who-is-out)',
  )
  assert.equal(other.reason, '') // private reason stripped
  assert.equal(other.type, 'vacation') // type/dates retained for the calendar
})

test("employee never sees others' pending or rejected leaves", () => {
  const v = visibleLeavesForEmployee(leaves, 'E-1')
  assert.ok(!v.some((l) => l.id === 'L-4')) // E-2 pending hidden
  assert.ok(!v.some((l) => l.id === 'L-5')) // E-3 rejected hidden
})

test('who-is-out-today data is preserved for employees', () => {
  // All approved leaves covering a date must still be visible to an employee.
  const v = visibleLeavesForEmployee(leaves, 'E-1')
  const approvedOnDec2 = v.filter(
    (l) =>
      l.status === 'approved' && l.from <= '2026-12-02' && '2026-12-02' <= l.to,
  )
  assert.deepEqual(approvedOnDec2.map((l) => l.personId).sort(), ['E-1', 'E-2'])
})

test('handles empty / missing input', () => {
  assert.deepEqual(visibleLeavesForEmployee([], 'E-1'), [])
  assert.deepEqual(visibleLeavesForEmployee(undefined, 'E-1'), [])
})
