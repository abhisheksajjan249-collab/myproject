import { useCallback, useEffect, useState } from "react";
import { Clock, RefreshCw, AlarmClock, Users } from "lucide-react";
import { api } from "../../lib/api";
import type {
  PendingInsights as PendingData,
  InsightsResponse,
} from "../../types";
import { LEAVE_TYPE_META } from "../../lib/leave";
import { formatDate } from "../../lib/format";
import { IntelCard, AiNarrative, Metric, Bars } from "./shared";

export default function PendingInsights() {
  const [data, setData] = useState<InsightsResponse<PendingData> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(await api.insights<PendingData>("pending"));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load insights.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const s = data?.stats;
  const typeLabels: Record<string, number> = {};
  if (s) {
    for (const [k, v] of Object.entries(s.byType)) {
      const meta = LEAVE_TYPE_META[k as keyof typeof LEAVE_TYPE_META];
      typeLabels[meta ? meta.label : k] = v;
    }
  }

  return (
    <IntelCard
      title="Pending leave insights"
      subtitle="AI only advises — you keep full approval control"
      icon={<Clock size={18} />}
      action={
        <button onClick={load} disabled={loading} className="btn-ghost">
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      }
    >
      {error ? (
        <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-600">
          {error}
        </p>
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-3 gap-3">
            <Metric label="Pending requests" value={s?.total ?? "—"} />
            <Metric
              label="Waiting 3+ days"
              value={s?.longWaitingCount ?? "—"}
            />
            <Metric label="Date overlaps" value={s?.overlapCount ?? "—"} />
          </div>

          <AiNarrative
            loading={loading}
            text={data?.ai ?? null}
            error={data?.aiError ?? null}
          />

          {s && s.total > 0 && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div>
                <p className="mb-3 text-sm font-semibold text-slate-700">
                  By leave type
                </p>
                <Bars data={typeLabels} />
              </div>
              <div>
                <p className="mb-3 text-sm font-semibold text-slate-700">
                  By department
                </p>
                <Bars data={s.byDepartment} />
              </div>
            </div>
          )}

          {s && s.longWaiting.length > 0 && (
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-slate-700">
                <AlarmClock size={15} className="text-amber-500" /> Waiting
                longest
              </p>
              <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200/70">
                {s.longWaiting.map((l) => (
                  <div
                    key={l.id}
                    className="flex items-center justify-between gap-3 bg-white/70 px-4 py-2.5 text-sm"
                  >
                    <span className="font-medium text-slate-800">{l.name}</span>
                    <span className="text-xs text-slate-500">
                      {formatDate(l.from)} → {formatDate(l.to)}
                    </span>
                    <span className="chip bg-amber-50 text-amber-700">
                      {l.waitingDays} day{l.waitingDays === 1 ? "" : "s"}{" "}
                      waiting
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {s && s.overlaps.length > 0 && (
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-slate-700">
                <Users size={15} className="text-brand-600" /> Overlapping
                requests
              </p>
              <div className="space-y-1.5">
                {s.overlaps.map((o, i) => (
                  <p
                    key={i}
                    className="rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-600"
                  >
                    <span className="font-medium text-slate-800">
                      {o.a.name}
                    </span>{" "}
                    &{" "}
                    <span className="font-medium text-slate-800">
                      {o.b.name}
                    </span>{" "}
                    overlap {formatDate(o.from)} → {formatDate(o.to)}
                  </p>
                ))}
              </div>
            </div>
          )}

          {s && s.total === 0 && !loading && (
            <p className="text-sm text-slate-500">
              No pending leave requests right now — the queue is clear. 🎉
            </p>
          )}
        </div>
      )}
    </IntelCard>
  );
}
