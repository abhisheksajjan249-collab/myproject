import { test } from "node:test";
import assert from "node:assert/strict";
import {
  daysBetween,
  coversDate,
  rangesOverlap,
  computeDailyStats,
  computePendingInsights,
  computeMonthlyReport,
} from "../../api/_insights.js";

const people = [
  {
    id: "E-1",
    role: "employee",
    firstName: "Aarav",
    lastName: "S",
    department: "Engineering",
    status: "active",
    createdAt: "2026-12-01T09:00:00Z",
    startDate: "2026-11-02",
  },
  {
    id: "E-2",
    role: "employee",
    firstName: "Meera",
    lastName: "I",
    department: "Engineering",
    status: "active",
    createdAt: "2026-11-10T09:00:00Z",
    startDate: "2026-11-10",
  },
  {
    id: "E-3",
    role: "employee",
    firstName: "Kabir",
    lastName: "S",
    department: "Design",
    status: "onboarding",
    createdAt: "2026-12-01T09:00:00Z",
    startDate: "2026-12-01",
  },
  {
    id: "I-1",
    role: "intern",
    firstName: "Nia",
    lastName: "R",
    department: "AI Research",
    status: "active",
    createdAt: "2026-10-15T09:00:00Z",
    startDate: "2026-10-15",
  },
];

const leaves = [
  {
    id: "L-1",
    personId: "E-1",
    type: "casual",
    from: "2026-12-01",
    to: "2026-12-01",
    status: "approved",
    createdAt: "2026-11-28T09:00:00Z",
  },
  {
    id: "L-2",
    personId: "E-2",
    type: "sick",
    from: "2026-12-01",
    to: "2026-12-03",
    status: "pending",
    createdAt: "2026-11-25T09:00:00Z",
  },
  {
    id: "L-3",
    personId: "E-3",
    type: "casual",
    from: "2026-12-02",
    to: "2026-12-02",
    status: "pending",
    createdAt: "2026-12-01T09:00:00Z",
  },
  {
    id: "L-4",
    personId: "I-1",
    type: "vacation",
    from: "2026-11-01",
    to: "2026-11-05",
    status: "rejected",
    createdAt: "2026-11-01T09:00:00Z",
  },
];

const TODAY = "2026-12-01";

test("daysBetween counts whole days", () => {
  assert.equal(daysBetween("2026-11-25", "2026-12-01"), 6);
  assert.equal(daysBetween("2026-12-01", "2026-12-01"), 0);
});

test("coversDate / rangesOverlap are inclusive", () => {
  assert.equal(
    coversDate({ from: "2026-12-01", to: "2026-12-03" }, "2026-12-02"),
    true,
  );
  assert.equal(
    coversDate({ from: "2026-12-01", to: "2026-12-03" }, "2026-12-04"),
    false,
  );
  assert.equal(
    rangesOverlap(
      { from: "2026-12-01", to: "2026-12-03" },
      { from: "2026-12-02", to: "2026-12-02" },
    ),
    true,
  );
  assert.equal(
    rangesOverlap(
      { from: "2026-12-01", to: "2026-12-01" },
      { from: "2026-12-05", to: "2026-12-06" },
    ),
    false,
  );
});

test("computeDailyStats uses real counts", () => {
  const s = computeDailyStats(people, leaves, TODAY);
  assert.equal(s.totalEmployees, 3);
  assert.equal(s.activeEmployees, 2);
  assert.equal(s.totalInterns, 1);
  assert.equal(s.onLeaveTodayCount, 1); // only L-1 (approved, covers today)
  assert.equal(s.onLeaveToday[0].name, "Aarav S");
  assert.equal(s.pendingLeaves, 2);
  assert.equal(s.approvedLeaves, 1);
  assert.equal(s.rejectedLeaves, 1);
  assert.equal(s.newThisMonth, 2); // E-1 and E-3 created in Dec
  assert.equal(s.topDepartment, "Engineering");
  assert.equal(s.byDepartment.Engineering, 2);
});

test("computePendingInsights computes waiting time and overlaps", () => {
  const s = computePendingInsights(leaves, people, TODAY);
  assert.equal(s.total, 2);
  assert.equal(s.byType.sick, 1);
  assert.equal(s.byType.casual, 1);
  assert.equal(s.byDepartment.Engineering, 1);
  assert.equal(s.byDepartment.Design, 1);
  // L-2 created 2026-11-25 → 6 days waiting (>=3); L-3 created 2026-12-01 → 0 days
  assert.equal(s.longWaitingCount, 1);
  assert.equal(s.longWaiting[0].id, "L-2");
  assert.equal(s.longWaiting[0].waitingDays, 6);
  // L-2 (12-01→12-03) overlaps L-3 (12-02)
  assert.equal(s.overlapCount, 1);
});

test("computePendingInsights never mutates the input leaves", () => {
  const snapshot = JSON.stringify(leaves);
  computePendingInsights(leaves, people, TODAY);
  assert.equal(JSON.stringify(leaves), snapshot);
});

test("computeMonthlyReport scopes to the selected month", () => {
  const dec = computeMonthlyReport(people, leaves, "2026-12");
  assert.equal(dec.newRegistrations, 2); // E-1, E-3
  assert.equal(dec.newEmployees, 2);
  assert.equal(dec.newInterns, 0);
  assert.equal(dec.leavesCreated, 1); // only L-3 created in Dec
  assert.equal(dec.pendingLeaves, 1);

  const nov = computeMonthlyReport(people, leaves, "2026-11");
  assert.equal(nov.newRegistrations, 1); // E-2
  assert.equal(nov.leavesCreated, 3); // L-1, L-2, L-4
  assert.equal(nov.pendingLeaves, 1); // only L-2
  assert.equal(nov.approvedLeaves, 1); // L-1
  assert.equal(nov.rejectedLeaves, 1); // L-4

  const empty = computeMonthlyReport(people, leaves, "2025-01");
  assert.equal(empty.newRegistrations, 0);
  assert.equal(empty.leavesCreated, 0);
});
