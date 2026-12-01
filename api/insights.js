// AI HR Intelligence — computed statistics + an optional AI narrative.
//
// GET /api/insights?type=daily
// GET /api/insights?type=pending
// GET /api/insights?type=monthly&month=YYYY-MM
//
// Restricted to HR / super-admin. All numbers are computed from real DB rows by
// the pure helpers in _insights.js; the AI only ever receives the aggregates
// and writes a short narrative. If AI is unavailable the stats still return
// (200) with an `aiError` so the UI can show data without a working model.
import { sql, hasDb } from "./_db.js";
import { requireAuth, ensureSchema, toISODate } from "./_auth.js";
import { callOpenRouter, rateLimit, AIError } from "./_ai.js";
import {
  computeDailyStats,
  computePendingInsights,
  computeMonthlyReport,
  buildDailyPrompt,
  buildPendingPrompt,
  buildMonthlyPrompt,
} from "./_insights.js";

function toPerson(r) {
  return {
    id: r.id,
    role: r.role,
    firstName: r.first_name,
    lastName: r.last_name,
    department: r.department,
    position: r.position,
    location: r.location,
    status: r.status,
    startDate: toISODate(r.start_date),
    createdAt: r.created_at,
  };
}
function toLeave(r) {
  return {
    id: r.id,
    personId: r.person_id,
    type: r.type,
    from: toISODate(r.from_date),
    to: toISODate(r.to_date),
    status: r.status,
    createdBy: r.created_by,
    createdAt: r.created_at,
  };
}

function localToday() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default async function handler(req, res) {
  if (!hasDb) {
    res.status(503).json({ error: "Database not configured." });
    return;
  }
  if (req.method !== "GET") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }
  const auth = requireAuth(req, ["hr", "super_admin"]);
  if (!auth) {
    res.status(403).json({ error: "HR access required." });
    return;
  }

  try {
    await ensureSchema();
    const type = (req.query?.type || "daily").toString();
    const today = localToday();

    const [peopleRows, leaveRows] = await Promise.all([
      sql`select * from people`,
      sql`select * from leaves`,
    ]);
    const people = peopleRows.map(toPerson);
    const leaves = leaveRows.map(toLeave);

    let stats;
    let messages;
    if (type === "pending") {
      stats = computePendingInsights(leaves, people, today);
      messages = buildPendingPrompt(stats);
    } else if (type === "monthly") {
      const month = /^\d{4}-\d{2}$/.test(req.query?.month || "")
        ? req.query.month
        : today.slice(0, 7);
      stats = computeMonthlyReport(people, leaves, month);
      messages = buildMonthlyPrompt(stats);
    } else {
      stats = computeDailyStats(people, leaves, today);
      messages = buildDailyPrompt(stats);
    }

    // AI narrative (best-effort). Rate-limited per user.
    let ai = null;
    let aiError = null;
    const rl = rateLimit(`insights:${auth.sub}`, {
      limit: 30,
      windowMs: 60_000,
    });
    if (!rl.ok) {
      aiError = "Too many AI requests — please wait a moment and refresh.";
    } else {
      try {
        ai = await callOpenRouter(messages, { timeoutMs: 20_000 });
      } catch (e) {
        aiError =
          e instanceof AIError
            ? e.message
            : "The AI summary is unavailable right now.";
      }
    }

    res.status(200).json({
      type,
      stats,
      ai,
      aiError,
      generatedAt: new Date().toISOString(),
    });
  } catch (e) {
    res.status(500).json({ error: String(e?.message || e) });
  }
}
