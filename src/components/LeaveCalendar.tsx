import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, CalendarRange } from "lucide-react";
import type { Leave, Person } from "../types";
import { LEAVE_TYPE_META, coversDate } from "../lib/leave";
import Avatar from "./Avatar";
import { formatDate } from "../lib/format";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const iso = (y: number, m: number, d: number) =>
  `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

export default function LeaveCalendar({
  leaves,
  getPerson,
  meId,
}: {
  leaves: Leave[];
  getPerson: (id: string) => Person | undefined;
  meId?: string;
}) {
  const now = new Date();
  const [cursor, setCursor] = useState({
    y: now.getFullYear(),
    m: now.getMonth(),
  });
  const [selected, setSelected] = useState<string | null>(null);

  const approved = useMemo(
    () => leaves.filter((l) => l.status === "approved"),
    [leaves],
  );
  const leavesOn = (dISO: string) =>
    approved.filter((l) => coversDate(l, dISO));

  const todayISOstr = iso(now.getFullYear(), now.getMonth(), now.getDate());
  const monthLabel = new Date(cursor.y, cursor.m, 1).toLocaleDateString(
    "en-IN",
    {
      month: "long",
      year: "numeric",
    },
  );
  const firstDow = new Date(cursor.y, cursor.m, 1).getDay();
  const daysInMonth = new Date(cursor.y, cursor.m + 1, 0).getDate();

  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDow; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const prev = () =>
    setCursor((c) =>
      c.m === 0 ? { y: c.y - 1, m: 11 } : { y: c.y, m: c.m - 1 },
    );
  const next = () =>
    setCursor((c) =>
      c.m === 11 ? { y: c.y + 1, m: 0 } : { y: c.y, m: c.m + 1 },
    );

  const selList = selected ? leavesOn(selected) : [];

  return (
    <section className="card ring-grad p-6">
      <div className="mb-5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <CalendarRange size={18} className="text-brand-600" />
          <h2 className="font-bold text-slate-900">Leave calendar</h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={prev}
            className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100"
            aria-label="Previous month"
          >
            <ChevronLeft size={16} />
          </button>
          <span className="min-w-[8.5rem] text-center text-sm font-semibold text-slate-700">
            {monthLabel}
          </span>
          <button
            onClick={next}
            className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100"
            aria-label="Next month"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      <div className="mb-1.5 grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold uppercase tracking-wide text-slate-400">
        {WEEKDAYS.map((w) => (
          <div key={w}>{w}</div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1.5">
        {cells.map((d, i) => {
          if (d === null) return <div key={`e${i}`} />;
          const dISO = iso(cursor.y, cursor.m, d);
          const day = leavesOn(dISO);
          const isToday = dISO === todayISOstr;
          const isSel = dISO === selected;
          return (
            <button
              key={dISO}
              onClick={() => setSelected(isSel ? null : dISO)}
              className={`relative flex aspect-square flex-col rounded-xl border p-1.5 text-left transition ${
                isSel
                  ? "border-brand-500 ring-2 ring-brand-500/30"
                  : isToday
                    ? "border-brand-300 bg-brand-50/50"
                    : "border-slate-200/70 bg-white/60 hover:border-brand-200"
              }`}
            >
              <span
                className={`text-xs ${isToday ? "font-bold text-brand-700" : "text-slate-600"}`}
              >
                {d}
              </span>
              {day.length > 0 && (
                <>
                  <div className="mt-auto flex flex-wrap gap-0.5">
                    {day.slice(0, 3).map((l) => (
                      <span
                        key={l.id}
                        className={`h-1.5 w-1.5 rounded-full ${LEAVE_TYPE_META[l.type].dot}`}
                      />
                    ))}
                  </div>
                  <span className="absolute right-1 top-1 rounded-full bg-brand-600 px-1 text-[9px] font-bold leading-4 text-white">
                    {day.length}
                  </span>
                </>
              )}
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        {selected && (
          <motion.div
            key={selected}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            className="mt-5 border-t border-slate-100 pt-4"
          >
            <p className="mb-3 text-sm font-semibold text-slate-700">
              {formatDate(selected)} — {selList.length} on leave
            </p>
            {selList.length ? (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {selList.map((l) => {
                  const p = getPerson(l.personId);
                  return (
                    <div
                      key={l.id}
                      className="flex items-center gap-2.5 rounded-xl border border-slate-200/70 bg-white/60 p-2.5"
                    >
                      {p && (
                        <Avatar
                          first={p.firstName}
                          last={p.lastName}
                          color={p.avatarColor}
                          size={32}
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-800">
                          {p ? `${p.firstName} ${p.lastName}` : l.personId}
                          {meId && l.personId === meId && (
                            <span className="ml-1 text-xs text-slate-400">
                              (you)
                            </span>
                          )}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {p
                            ? p.role === "employee"
                              ? "Employee"
                              : "Intern"
                            : ""}{" "}
                          · {LEAVE_TYPE_META[l.type].label}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-slate-500">
                Nobody is on leave this day.
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
