import { useCallback, useEffect, useState } from "react";
import { Sunrise, RefreshCw } from "lucide-react";
import { api } from "../../lib/api";
import type { DailyStats, InsightsResponse } from "../../types";
import { IntelCard, AiNarrative, Metric, Bars } from "./shared";

export default function DailySummary() {
  const [data, setData] = useState<InsightsResponse<DailyStats> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(await api.insights<DailyStats>("daily"));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load the summary.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const s = data?.stats;

  return (
    <IntelCard
      title="Daily HR summary"
      subtitle="A live snapshot of your organization"
      icon={<Sunrise size={18} />}
      action={
        <button
          onClick={load}
          disabled={loading}
          className="btn-ghost"
          title="Refresh summary"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh summary
        </button>
      }
    >
      {error ? (
        <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-600">
          {error}
        </p>
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <Metric
              label="Active employees"
              value={s?.activeEmployees ?? "—"}
            />
            <Metric label="Total employees" value={s?.totalEmployees ?? "—"} />
            <Metric label="Interns" value={s?.totalInterns ?? "—"} />
            <Metric
              label="On leave today"
              value={s?.onLeaveTodayCount ?? "—"}
            />
            <Metric label="Pending leave" value={s?.pendingLeaves ?? "—"} />
            <Metric label="New this month" value={s?.newThisMonth ?? "—"} />
          </div>

          <AiNarrative
            loading={loading}
            text={data?.ai ?? null}
            error={data?.aiError ?? null}
          />

          {s && Object.keys(s.byDepartment).length > 0 && (
            <div>
              <p className="mb-3 text-sm font-semibold text-slate-700">
                Headcount by department
              </p>
              <Bars data={s.byDepartment} />
            </div>
          )}
        </div>
      )}
    </IntelCard>
  );
}
