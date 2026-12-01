import { useCallback, useEffect, useState } from "react";
import { CalendarRange, Download, Loader2 } from "lucide-react";
import { api } from "../../lib/api";
import type {
  MonthlyReport as MonthlyData,
  InsightsResponse,
} from "../../types";
import { rowsToCSV, downloadCSV } from "../../lib/csv";
import { IntelCard, AiNarrative, Metric, Bars } from "./shared";

function currentMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export default function MonthlyReport() {
  const [month, setMonth] = useState(currentMonth());
  const [data, setData] = useState<InsightsResponse<MonthlyData> | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async (m: string) => {
    setLoading(true);
    setError("");
    try {
      setData(await api.insights<MonthlyData>("monthly", m));
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Failed to generate the report.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(month);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const s = data?.stats;

  function exportCSV() {
    if (!s) return;
    const rows: (string | number)[][] = [
      ["Month", s.month],
      ["Total employees", s.totalEmployees],
      ["Total interns", s.totalInterns],
      ["New registrations", s.newRegistrations],
      ["New employees", s.newEmployees],
      ["New interns", s.newInterns],
      ["Leaves created", s.leavesCreated],
      ["Leaves approved", s.approvedLeaves],
      ["Leaves rejected", s.rejectedLeaves],
      ["Leaves pending", s.pendingLeaves],
      [],
      ["Department", "Headcount"],
      ...Object.entries(s.byDepartment),
      [],
      ["Status", "Count"],
      ...Object.entries(s.byStatus),
    ];
    downloadCSV(
      `hr-report-${s.month}.csv`,
      rowsToCSV(["Metric", "Value"], rows),
    );
  }

  return (
    <IntelCard
      title="Monthly HR report"
      subtitle="Calculated statistics plus an AI-written summary"
      icon={<CalendarRange size={18} />}
      action={
        <div className="flex items-center gap-2">
          <input
            type="month"
            value={month}
            onChange={(e) => {
              setMonth(e.target.value);
              if (e.target.value) load(e.target.value);
            }}
            className="input h-10 w-auto py-1.5"
          />
          <button
            onClick={exportCSV}
            disabled={!s || loading}
            className="btn-ghost"
            title="Export CSV"
          >
            <Download size={16} /> CSV
          </button>
        </div>
      }
    >
      {error ? (
        <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-600">
          {error}
        </p>
      ) : loading ? (
        <div className="flex items-center gap-2 py-6 text-sm text-slate-500">
          <Loader2 size={16} className="animate-spin" /> Generating report…
        </div>
      ) : (
        s && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              <Metric label="New registrations" value={s.newRegistrations} />
              <Metric label="New employees" value={s.newEmployees} />
              <Metric label="New interns" value={s.newInterns} />
              <Metric label="Leaves created" value={s.leavesCreated} />
              <Metric label="Leaves approved" value={s.approvedLeaves} />
            </div>

            <div className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-500">
              The metrics above are calculated directly from the database. The
              summary below is AI-generated.
            </div>

            <AiNarrative
              text={data?.ai ?? null}
              error={data?.aiError ?? null}
            />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div>
                <p className="mb-3 text-sm font-semibold text-slate-700">
                  Headcount by department
                </p>
                <Bars data={s.byDepartment} />
              </div>
              <div>
                <p className="mb-3 text-sm font-semibold text-slate-700">
                  Workforce by status
                </p>
                <Bars data={s.byStatus} />
              </div>
            </div>

            {s.newRegistrations === 0 && s.leavesCreated === 0 && (
              <p className="text-sm text-slate-500">
                No new registrations or leave activity recorded for this month.
              </p>
            )}
          </div>
        )
      )}
    </IntelCard>
  );
}
