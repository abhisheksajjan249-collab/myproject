import { useState } from "react";
import { Search, Loader2, Sparkles, Wand2 } from "lucide-react";
import { api } from "../../lib/api";
import type { SearchResponse } from "../../types";
import Avatar from "../Avatar";
import StatusBadge from "../StatusBadge";
import { formatDate } from "../../lib/format";
import { IntelCard } from "./shared";

const EXAMPLES = [
  "Show all employees in Engineering",
  "Find employees who joined in November 2026",
  "Show all interns",
  "Find employees working in Bengaluru",
  "Employees whose designation is Software Engineer",
];

export default function EmployeeSearch() {
  const [query, setQuery] = useState("");
  const [res, setRes] = useState<SearchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function run(q: string) {
    const text = q.trim();
    if (!text || loading) return;
    setLoading(true);
    setError("");
    try {
      setRes(await api.search(text));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Search failed.");
      setRes(null);
    } finally {
      setLoading(false);
    }
  }

  const activeFilters = res ? Object.entries(res.filters) : [];

  return (
    <IntelCard
      title="Ask about your people"
      subtitle="Search employees and interns in plain English"
      icon={<Wand2 size={18} />}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(query);
        }}
        className="flex flex-col gap-2 sm:flex-row"
      >
        <div className="relative flex-1">
          <Search
            size={18}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            className="input pl-10"
            placeholder="e.g. Show all employees in AI Research"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <button
          type="submit"
          disabled={loading || !query.trim()}
          className="btn-primary shrink-0"
        >
          {loading ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <Search size={16} />
          )}
          Search
        </button>
      </form>

      {!res && !error && (
        <div className="mt-4 flex flex-wrap gap-2">
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              onClick={() => {
                setQuery(ex);
                run(ex);
              }}
              className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
            >
              {ex}
            </button>
          ))}
        </div>
      )}

      {error && (
        <p className="mt-4 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-600">
          {error}
        </p>
      )}

      {res && (
        <div className="mt-5">
          <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
            <span className="font-semibold text-slate-900">
              {res.count} result{res.count === 1 ? "" : "s"}
            </span>
            {res.source === "ai" && (
              <span className="chip bg-brand-50 text-brand-700">
                <Sparkles size={12} /> AI-interpreted
              </span>
            )}
            {activeFilters.map(([k, v]) => (
              <span key={k} className="chip bg-slate-100 text-slate-600">
                {k}: {String(v)}
              </span>
            ))}
          </div>

          {res.results.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
              No people match that search. Try rephrasing or broadening it.
            </p>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-slate-200/70">
              <div className="divide-y divide-slate-100">
                {res.results.map((p) => (
                  <div
                    key={p.id}
                    className="flex flex-wrap items-center gap-3 bg-white/70 px-4 py-3"
                  >
                    <Avatar
                      first={p.firstName}
                      last={p.lastName}
                      color={p.avatarColor}
                      size={40}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-slate-900">
                        {p.firstName} {p.lastName}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {p.position || "—"} · {p.department || "—"}
                        {p.location ? ` · ${p.location}` : ""}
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
                    <StatusBadge status={p.status} />
                    <span className="hidden text-xs text-slate-400 sm:block">
                      joined {p.startDate ? formatDate(p.startDate) : "—"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </IntelCard>
  );
}
