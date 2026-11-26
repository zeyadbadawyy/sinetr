
import { Card } from "@/components/ui/Card";

type ExerciseTrend = {
  exerciseId: string;
  exerciseName: string;
  sessionCount: number;
  latestEstimatedOneRepMax: number;
  latestSessionDate: Date;
  changePercent: number | null;
  status: "improving" | "declining" | "steady" | "insufficient_data";
};

const statusLabels = {
  improving: "Improving",
  declining: "Declining",
  steady: "Steady",
  insufficient_data: "Building history",
};

const statusStyles = {
  improving: "bg-emerald-500/10 text-emerald-600",
  declining: "bg-red-500/10 text-red-600",
  steady: "bg-surface-muted text-muted",
  insufficient_data: "bg-surface-muted text-muted",
};

export function ExerciseTrends({
  trends,
}: {
  trends: ExerciseTrend[];
}) {
  return (
    <section>
      <div className="mb-4">
        <h2 className="text-xl font-semibold">Exercise performance</h2>
        <p className="mt-1 text-sm text-muted">
          Track estimated strength changes across your completed sessions.
        </p>
      </div>

      {trends.length === 0 ? (
        <Card className="p-6">
          <p className="font-medium">No strength trends yet.</p>
          <p className="mt-2 text-sm text-muted">
            Complete strength workouts with recorded weights and reps.
            Your exercise trends will appear here automatically.
          </p>
        </Card>
      ) : (
        <>
          <p className="mb-4 text-xs text-muted">
            Trend classifications require at least six recorded sessions:
            the latest three are compared with the preceding three.
            Changes within ±2% are considered steady.
          </p>

          <div className="grid gap-3 md:grid-cols-2">
            {trends.map((trend) => (
              <Card key={trend.exerciseId} className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate font-semibold">
                      {trend.exerciseName}
                    </h3>

                    <p className="mt-1 text-xs text-muted">
                      {trend.sessionCount} recorded sessions
                    </p>
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${statusStyles[trend.status]}`}
                  >
                    {statusLabels[trend.status]}
                  </span>
                </div>

                <div className="mt-5 flex items-end justify-between gap-3">
                  <div>
                    <p className="text-xs text-muted">
                      Latest estimated 1RM
                    </p>

                    <p className="mt-1 text-2xl font-semibold tabular-nums">
                      {trend.latestEstimatedOneRepMax.toLocaleString(
                        undefined,
                        { maximumFractionDigits: 1 },
                      )}{" "}
                      <span className="text-sm font-normal text-muted">
                        kg
                      </span>
                    </p>
                  </div>

                  {trend.changePercent !== null && (
                    <p
                      className={`text-sm font-semibold tabular-nums ${
                        trend.changePercent > 0
                          ? "text-emerald-600"
                          : trend.changePercent < 0
                            ? "text-red-600"
                            : "text-muted"
                      }`}
                    >
                      {trend.changePercent > 0 ? "+" : ""}
                      {trend.changePercent}%
                    </p>
                  )}
                </div>

                <p className="mt-3 text-xs text-muted">
                  Latest session:{" "}
                  {trend.latestSessionDate.toLocaleDateString(undefined, {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </p>
              </Card>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
