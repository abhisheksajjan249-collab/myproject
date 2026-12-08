import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  leaveDaysInclusive,
  usedByType,
  computeBalances,
  DEFAULT_ENTITLEMENTS,
} from '../../api/_leavebalance.js'

test('leaveDaysInclusive counts both endpoints', () => {
  assert.equal(leaveDaysInclusive('2026-12-01', '2026-12-01'), 1)
  assert.equal(leaveDaysInclusive('2026-12-01', '2026-12-03'), 3)
})

const leaves = [
  { type: 'casual', from: '2026-02-02', to: '2026-02-03', status: 'approved' }, // 2 used
  { type: 'casual', from: '2026-05-10', to: '2026-05-10', status: 'approved' }, // 1 used
  { type: 'sick', from: '2026-03-01', to: '2026-03-02', status: 'approved' }, // 2 used
  { type: 'casual', from: '2026-06-01', to: '2026-06-02', status: 'pending' }, // not counted
  {
    type: 'vacation',
    from: '2025-12-20',
    to: '2025-12-31',
    status: 'approved',
  }, // prior year
  { type: 'wfh', from: '2026-04-01', to: '2026-04-02', status: 'approved' }, // used-only
]

test('usedByType counts only approved leaves in the year', () => {
  const u = usedByType(leaves, 2026)
  assert.equal(u.casual, 3)
  assert.equal(u.sick, 2)
  assert.equal(u.wfh, 2)
  assert.equal(u.vacation, undefined) // the only vacation was in 2025
})

test('computeBalances uses defaults and subtracts used', () => {
  const rows = computeBalances(leaves, 2026)
  const casual = rows.find((r) => r.type === 'casual')
  assert.equal(casual.entitled, DEFAULT_ENTITLEMENTS.casual) // 12
  assert.equal(casual.used, 3)
  assert.equal(casual.remaining, 9)

  const vacation = rows.find((r) => r.type === 'vacation')
  assert.equal(vacation.used, 0)
  assert.equal(vacation.remaining, DEFAULT_ENTITLEMENTS.vacation)

  const wfh = rows.find((r) => r.type === 'wfh')
  assert.equal(wfh.capped, false)
  assert.equal(wfh.entitled, null)
  assert.equal(wfh.used, 2)
})

test('computeBalances honours custom entitlements and never goes negative', () => {
  const rows = computeBalances(leaves, 2026, { casual: 2 })
  const casual = rows.find((r) => r.type === 'casual')
  assert.equal(casual.entitled, 2)
  assert.equal(casual.used, 3)
  assert.equal(casual.remaining, 0) // clamped, not -1
})
