import { useMemo } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Users,
  GraduationCap,
  CalendarDays,
  UserPlus,
  ArrowUpRight,
} from "lucide-react";
import { useHR } from "../context/HRContext";
import { DEPARTMENTS } from "../data/mockData";
import { leavesOnDate } from "../lib/leave";
import Hero from "../components/Hero";
import DailySummary from "../components/intelligence/DailySummary";
import AnnouncementList from "../components/AnnouncementList";
import OnLeaveToday from "../components/OnLeaveToday";
import StatCard from "../components/StatCard";
import Avatar from "../components/Avatar";
import StatusBadge from "../components/StatusBadge";
import { STATUS_META, formatDate } from "../lib/format";
import type { Status } from "../types";

export default function Dashboard() {
  const { people, session, leaves, announcements, getPerson } = useHR();
  const onLeaveToday = leavesOnDate(leaves).length;

  const stats = useMemo(() => {
    const employees = people.filter((p) => p.role === "employee");
    const interns = people.filter((p) => p.role === "intern");
    const now = new Date();
    const newThisMonth = people.filter((p) => {
      const d = new Date(p.createdAt);
      return (
        d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
      );
    });
    const activeDepts = new Set(people.map((p) => p.department));
    return {
      employees: employees.length,
      interns: interns.length,
      departments: activeDepts.size,
      newThisMonth: newThisMonth.length,
    };
  }, [people]);

  const byDept = useMemo(() => {
    const counts = DEPARTMENTS.map((d) => ({
      name: d,
      count: people.filter((p) => p.department === d).length,
    })).filter((d) => d.count > 0);
    const max = Math.max(1, ...counts.map((c) => c.count));
    return { counts: counts.sort((a, b) => b.count - a.count), max };
  }, [people]);

  const byStatus = useMemo(() => {
    const keys = Object.keys(STATUS_META) as Status[];
    return keys.map((k) => ({
      status: k,
      count: people.filter((p) => p.status === k).length,
    }));
  }, [people]);

  const recent = useMemo(
    () =>
      [...people]
        .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
        .slice(0, 5),
    [people],
  );

  const greetName = session?.name ?? "there";

  return (
    <div>
      <Hero
        title={`Welcome back, ${greetName} 👋`}
        subtitle="Here's what's happening across CodeOrigin.AI today."
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Employees"
          value={stats.employees}
          icon={Users}
          gradient="from-brand-600 to-brand-400"
          index={0}
        />
        <StatCard
          label="Interns"
          value={stats.interns}
          icon={GraduationCap}
          gradient="from-sky-500 to-blue-400"
          index={1}
        />
        <StatCard
          label="On leave today"
          value={onLeaveToday}
          icon={CalendarDays}
          gradient="from-fuchsia-500 to-pink-400"
          index={2}
        />
        <StatCard
          label="New this month"
          value={stats.newThisMonth}
          icon={UserPlus}
          gradient="from-emerald-500 to-teal-400"
          delta="live"
          index={3}
        />
      </div>

      <div className="mt-6">
        <DailySummary />
        <div className="mt-2 text-right">
          <Link
            to="/intelligence"
            className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700"
          >
            Open AI Intelligence <ArrowUpRight size={15} />
          </Link>
        </div>
      </div>

      <OnLeaveToday leaves={leaves} getPerson={getPerson} className="mt-6" />

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Department breakdown */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="card ring-grad p-6 lg:col-span-2"
        >
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="font-bold text-slate-900">
                Headcount by department
              </h2>
              <p className="text-sm text-slate-500">
                Distribution across active teams
              </p>
            </div>
            <Link
              to="/departments"
              className="flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700"
            >
              View all <ArrowUpRight size={15} />
            </Link>
          </div>

          <div className="space-y-4">
            {byDept.counts.map((d, i) => (
              <div key={d.name}>
                <div className="mb-1.5 flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-700">{d.name}</span>
                  <span className="font-semibold text-slate-900">
                    {d.count}
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${(d.count / byDept.max) * 100}%` }}
                    transition={{
                      delay: 0.2 + i * 0.08,
                      duration: 0.7,
                      ease: "easeOut",
                    }}
                    className="h-full rounded-full bg-gradient-to-r from-brand-600 to-accent-500"
                  />
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Status overview */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="card ring-grad p-6"
        >
          <h2 className="mb-5 font-bold text-slate-900">Workforce status</h2>
          <div className="space-y-3">
            {byStatus.map((s) => (
              <div
                key={s.status}
                className="flex items-center justify-between rounded-2xl border border-slate-200/60 bg-white/60 px-4 py-3"
              >
                <StatusBadge status={s.status} />
                <span className="text-lg font-bold text-slate-900">
                  {s.count}
                </span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Announcements */}
      <div className="mt-6">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-bold text-slate-900">Announcements</h2>
          <Link
            to="/announcements"
            className="flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700"
          >
            Manage <ArrowUpRight size={15} />
          </Link>
        </div>
        <AnnouncementList
          items={announcements.slice(0, 3)}
          emptyLabel="No announcements yet — post one from the Announcements page."
        />
      </div>

      {/* Recent registrations */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25 }}
        className="card mt-6 overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-slate-100 p-6">
          <div>
            <h2 className="font-bold text-slate-900">Recent registrations</h2>
            <p className="text-sm text-slate-500">
              Latest people added to the system
            </p>
          </div>
        </div>
        <div className="divide-y divide-slate-100">
          {recent.map((p) => (
            <Link
              key={p.id}
              to={`/people/${p.id}`}
              className="flex items-center gap-4 px-6 py-4 transition hover:bg-slate-50"
            >
              <Avatar
                first={p.firstName}
                last={p.lastName}
                color={p.avatarColor}
                size={42}
              />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-slate-900">
                  {p.firstName} {p.lastName}
                </p>
                <p className="truncate text-sm text-slate-500">
                  {p.position} · {p.department}
                </p>
              </div>
              <div className="hidden text-right sm:block">
                <StatusBadge status={p.status} />
                <p className="mt-1 text-xs text-slate-400">
                  {formatDate(p.createdAt)}
                </p>
              </div>
              <span
                className={`chip ${
                  p.role === "employee"
                    ? "bg-brand-50 text-brand-700"
                    : "bg-sky-50 text-sky-600"
                }`}
              >
                {p.role === "employee" ? "Employee" : "Intern"}
              </span>
            </Link>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
