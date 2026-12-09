import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  leaveDayValue,
  monthlyEntitlement,
  computeMonthlyBalance,
  inclusiveDays,
} from '../../api/_leavebalance.js'

test('monthly entitlement is 2 for employees, 1 for interns', () => {
  assert.equal(monthlyEntitlement('employee'), 2)
  assert.equal(monthlyEntitlement('intern'), 1)
  assert.equal(monthlyEntitlement('other'), 0)
})

test('inclusiveDays and half-day values', () => {
  assert.equal(inclusiveDays('2026-12-01', '2026-12-01'), 1)
  assert.equal(inclusiveDays('2026-12-01', '2026-12-03'), 3)
  assert.equal(
    leaveDayValue({
      from: '2026-12-01',
      to: '2026-12-01',
      dayPortion: 'first_half',
    }),
    0.5,
  )
  assert.equal(
    leaveDayValue({ from: '2026-12-01', to: '2026-12-01', dayPortion: 'full' }),
    1,
  )
  // half-day flag is ignored for multi-day ranges
  assert.equal(
    leaveDayValue({
      from: '2026-12-01',
      to: '2026-12-02',
      dayPortion: 'first_half',
    }),
    2,
  )
})

test('employee within allowance: used/remaining, no absent', () => {
  const leaves = [
    {
      type: 'casual',
      from: '2026-12-02',
      to: '2026-12-02',
      status: 'approved',
    },
    { type: 'sick', from: '2026-12-10', to: '2026-12-10', status: 'approved' },
  ]
  const b = computeMonthlyBalance('employee', leaves, '2026-12')
  assert.equal(b.entitled, 2)
  assert.equal(b.used, 2)
  assert.equal(b.remaining, 0)
  assert.equal(b.absent, 0)
})

test('exceeding the monthly allowance shows as absent', () => {
  const leaves = [
    {
      type: 'casual',
      from: '2026-12-02',
      to: '2026-12-02',
      status: 'approved',
    },
    { type: 'sick', from: '2026-12-05', to: '2026-12-05', status: 'approved' },
    {
      type: 'casual',
      from: '2026-12-09',
      to: '2026-12-09',
      status: 'approved',
    }, // 3rd day → 1 absent
  ]
  const b = computeMonthlyBalance('employee', leaves, '2026-12')
  assert.equal(b.used, 3) // actual paid days taken
  assert.equal(b.remaining, 0) // clamped at 0
  assert.equal(b.absent, 1) // the day beyond the 2-day allowance
})

test('intern gets 1 day; a half-day leaves 0.5 remaining', () => {
  const leaves = [
    {
      type: 'casual',
      from: '2026-12-02',
      to: '2026-12-02',
      status: 'approved',
      dayPortion: 'second_half',
    },
  ]
  const b = computeMonthlyBalance('intern', leaves, '2026-12')
  assert.equal(b.entitled, 1)
  assert.equal(b.used, 0.5)
  assert.equal(b.remaining, 0.5)
  assert.equal(b.absent, 0)
})

test('unpaid leave is absent; wfh is ignored; other months excluded', () => {
  const leaves = [
    {
      type: 'unpaid',
      from: '2026-12-03',
      to: '2026-12-03',
      status: 'approved',
    }, // absent
    { type: 'wfh', from: '2026-12-04', to: '2026-12-04', status: 'approved' }, // ignored
    {
      type: 'casual',
      from: '2026-11-02',
      to: '2026-11-02',
      status: 'approved',
    }, // prior month
    { type: 'casual', from: '2026-12-06', to: '2026-12-06', status: 'pending' }, // not approved
  ]
  const b = computeMonthlyBalance('employee', leaves, '2026-12')
  assert.equal(b.used, 0) // wfh ignored, unpaid not a paid type, others excluded
  assert.equal(b.absent, 1) // the unpaid day
  assert.equal(b.remaining, 2)
})

test('no carry-forward: last month usage does not affect this month', () => {
  const leaves = [
    {
      type: 'casual',
      from: '2026-11-02',
      to: '2026-11-03',
      status: 'approved',
    }, // 2 in Nov
  ]
  const dec = computeMonthlyBalance('employee', leaves, '2026-12')
  assert.equal(dec.used, 0)
  assert.equal(dec.remaining, 2)
})
