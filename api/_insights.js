// Pure HR analytics — no database, no network, no side effects.
//
// These functions take plain person/leave objects (the same camelCase shape
// the rest of the app uses) and return computed statistics. Keeping them pure
// makes them trivial to unit-test and guarantees every number shown to HR is
// derived from real records, never invented by the AI.

/** 'YYYY-MM-DD' for any ISO-ish string. */
export function dateOnly(v) {
  return v ? String(v).slice(0, 10) : "";
}
/** 'YYYY-MM' for any ISO-ish string. */
export function monthKey(v) {
  return v ? String(v).slice(0, 7) : "";
}
/** Whole days from a→b (b - a). Negative if b is before a. */
export function daysBetween(aISO, bISO) {
  const a = Date.parse(dateOnly(aISO) + "T00:00:00Z");
  const b = Date.parse(dateOnly(bISO) + "T00:00:00Z");
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.round((b - a) / 86_400_000);
}
/** True when dateISO falls within the leave's inclusive range. */
export function coversDate(leave, dateISO) {
  return leave.from <= dateISO && dateISO <= leave.to;
}
/** Two inclusive date ranges overlap. */
export function rangesOverlap(a, b) {
  return a.from <= b.to && b.from <= a.to;
}

function countBy(items, keyFn) {
  const out = {};
  for (const it of items) {
    const k = keyFn(it);
    if (k == null || k === "") continue;
    out[k] = (out[k] || 0) + 1;
  }
  return out;
}

function personName(people, id) {
  const p = people.find((x) => x.id === id);
  return p ? `${p.firstName} ${p.lastName}` : id;
}
function personDept(people, id) {
  const p = people.find((x) => x.id === id);
  return p ? p.department || "Unassigned" : "Unassigned";
}

/** Feature A — daily organisation snapshot. */
export function computeDailyStats(people, leaves, todayISO) {
  const today = dateOnly(todayISO);
  const curMonth = monthKey(todayISO);
  const employees = people.filter((p) => p.role === "employee");
  const interns = people.filter((p) => p.role === "intern");

  const onLeaveToday = leaves.filter(
    (l) => l.status === "approved" && coversDate(l, today),
  );
  const pending = leaves.filter((l) => l.status === "pending");
  const approved = leaves.filter((l) => l.status === "approved");
  const rejected = leaves.filter((l) => l.status === "rejected");

  const byDepartment = countBy(people, (p) => p.department || "Unassigned");
  const topDept =
    Object.entries(byDepartment).sort((a, b) => b[1] - a[1])[0]?.[0] || null;

  const newThisMonth = people.filter((p) => monthKey(p.createdAt) === curMonth);

  return {
    date: today,
    totalPeople: people.length,
    totalEmployees: employees.length,
    activeEmployees: employees.filter((p) => p.status === "active").length,
    totalInterns: interns.length,
    newThisMonth: newThisMonth.length,
    onLeaveToday: onLeaveToday.map((l) => ({
      personId: l.personId,
      name: personName(people, l.personId),
      type: l.type,
    })),
    onLeaveTodayCount: onLeaveToday.length,
    pendingLeaves: pending.length,
    approvedLeaves: approved.length,
    rejectedLeaves: rejected.length,
    byDepartment,
    topDepartment: topDept,
  };
}

/** Feature C — analysis of the pending-approval queue. */
export function computePendingInsights(leaves, people, todayISO) {
  const today = dateOnly(todayISO);
  const pending = leaves.filter((l) => l.status === "pending");

  const longWaiting = pending
    .map((l) => ({
      id: l.id,
      personId: l.personId,
      name: personName(people, l.personId),
      type: l.type,
      from: l.from,
      to: l.to,
      waitingDays: daysBetween(l.createdAt, today),
    }))
    .filter((l) => l.waitingDays >= 3)
    .sort((a, b) => b.waitingDays - a.waitingDays);

  // Date-range overlaps within the pending queue (possible staffing crunches).
  const overlaps = [];
  for (let i = 0; i < pending.length; i++) {
    for (let j = i + 1; j < pending.length; j++) {
      if (rangesOverlap(pending[i], pending[j])) {
        overlaps.push({
          a: {
            id: pending[i].id,
            name: personName(people, pending[i].personId),
          },
          b: {
            id: pending[j].id,
            name: personName(people, pending[j].personId),
          },
          from:
            pending[i].from < pending[j].from
              ? pending[j].from
              : pending[i].from,
          to: pending[i].to < pending[j].to ? pending[i].to : pending[j].to,
        });
      }
    }
  }

  return {
    total: pending.length,
    byType: countBy(pending, (l) => l.type),
    byDepartment: countBy(pending, (l) => personDept(people, l.personId)),
    longWaiting,
    longWaitingCount: longWaiting.length,
    overlaps,
    overlapCount: overlaps.length,
  };
}

/** Feature D — report for a single calendar month (key = 'YYYY-MM'). */
export function computeMonthlyReport(people, leaves, month) {
  const m = monthKey(month);
  const registered = people.filter((p) => monthKey(p.createdAt) === m);
  const leavesInMonth = leaves.filter((l) => monthKey(l.createdAt) === m);

  return {
    month: m,
    totalEmployees: people.filter((p) => p.role === "employee").length,
    totalInterns: people.filter((p) => p.role === "intern").length,
    newRegistrations: registered.length,
    newEmployees: registered.filter((p) => p.role === "employee").length,
    newInterns: registered.filter((p) => p.role === "intern").length,
    byDepartment: countBy(people, (p) => p.department || "Unassigned"),
    byStatus: countBy(people, (p) => p.status || "unknown"),
    leavesCreated: leavesInMonth.length,
    leavesByType: countBy(leavesInMonth, (l) => l.type),
    approvedLeaves: leavesInMonth.filter((l) => l.status === "approved").length,
    rejectedLeaves: leavesInMonth.filter((l) => l.status === "rejected").length,
    pendingLeaves: leavesInMonth.filter((l) => l.status === "pending").length,
  };
}

// ── Prompt builders ────────────────────────────────────────────────────────
// The AI only ever receives already-aggregated numbers (no raw PII beyond
// first names of people on leave), and is explicitly told not to invent data.

const GUARDRAIL =
  "You are CodeOrigin Intelligence, an HR analytics assistant. Use ONLY the JSON data provided. Never invent names, numbers, or records. Be concise, professional and factual. Do not output code or SQL.";

export function buildDailyPrompt(stats) {
  return [
    { role: "system", content: GUARDRAIL },
    {
      role: "user",
      content:
        "Write a short, friendly daily HR briefing (3-5 sentences) from this data. " +
        "Mention headcount, interns, people on leave today, and pending approvals. " +
        "JSON:\n" +
        JSON.stringify(stats),
    },
  ];
}

export function buildPendingPrompt(stats) {
  return [
    { role: "system", content: GUARDRAIL },
    {
      role: "user",
      content:
        "Summarise the pending leave queue in 3-5 sentences: totals, type mix, " +
        "anything waiting 3+ days, and any overlaps worth noting. Do NOT recommend " +
        "auto-approving; HR decides. JSON:\n" +
        JSON.stringify(stats),
    },
  ];
}

export function buildMonthlyPrompt(stats) {
  return [
    { role: "system", content: GUARDRAIL },
    {
      role: "user",
      content:
        `Write a concise monthly HR report summary for ${stats.month} (4-6 sentences) ` +
        "covering new registrations, department distribution, and leave activity. JSON:\n" +
        JSON.stringify(stats),
    },
  ];
}
