
import { Card } from "@/components/ui/Card";

type ProgressSession = {
  sessionId: string;
  completedAt: Date;
  workoutName: string | null;
  bestWeight: number;
  bestSetReps: number;
  totalVolume: number;
  completedSets: number;
};

type ChartProps = {
  title: string;
  description: string;
  sessions: ProgressSession[];
  valueKey: "bestWeight" | "totalVolume";
};

function ProgressChart({
  title,
  description,
  sessions,
  valueKey,
}: ChartProps) {
  const values = sessions.map((session) => session[valueKey]);

  const width = 720;
  const height = 280;
  const padding = {
    top: 20,
    right: 20,
    bottom: 42,
    left: 64,
  };

  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;

  const minValue = Math.min(...values);
  const maxValue = Math.max(...values);
  const spread = maxValue - minValue;
  const extraSpace =
    spread === 0
      ? Math.max(Math.abs(maxValue) * 0.12, 1)
      : spread * 0.12;

  const min = Math.max(0, minValue - extraSpace);
  const max = maxValue + extraSpace;
  const range = max - min || 1;

  const points = sessions.map((session, index) => {
    const x =
      sessions.length === 1
        ? padding.left + chartWidth / 2
        : padding.left +
          (index / (sessions.length - 1)) * chartWidth;

    const y =
      padding.top +
      ((max - session[valueKey]) / range) * chartHeight;

    return {
      x,
      y,
      value: session[valueKey],
      date: session.completedAt,
    };
  });

  const linePoints = points
    .map((point) => `${point.x},${point.y}`)
    .join(" ");

  const yTicks = Array.from({ length: 4 }, (_, index) => {
    return min + (range * (3 - index)) / 3;
  });

  const labelCount = Math.min(5, sessions.length);

  const xLabelIndexes = Array.from(
    { length: labelCount },
    (_, index) =>
      labelCount === 1
        ? 0
        : Math.round(
            (index * (sessions.length - 1)) /
              (labelCount - 1),
          ),
  );

  return (
    <Card className="p-5 sm:p-6">
      <div>
        <h3 className="font-semibold">{title}</h3>
        <p className="mt-1 text-sm text-muted">
          {description}
        </p>
      </div>

      <div className="mt-6 w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full overflow-visible text-blue-500"
          role="img"
          aria-label={title}
        >
          {yTicks.map((tick, index) => {
            const y =
              padding.top + (index / 3) * chartHeight;

            return (
              <g key={index}>
                <line
                  x1={padding.left}
                  x2={width - padding.right}
                  y1={y}
                  y2={y}
                  stroke="currentColor"
                  strokeOpacity="0.15"
                  strokeDasharray="4 5"
                />

                <text
                  x={padding.left - 12}
                  y={y + 4}
                  textAnchor="end"
                  fill="currentColor"
                  fillOpacity="0.65"
                  fontSize="12"
                >
                  {tick.toLocaleString(undefined, {
                    maximumFractionDigits: 1,
                  })}
                </text>
              </g>
            );
          })}

          <polyline
            points={linePoints}
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {points.map((point, index) => (
            <circle
              key={sessions[index].sessionId}
              cx={point.x}
              cy={point.y}
              r="4.5"
              fill="currentColor"
              stroke="var(--color-background, white)"
              strokeWidth="2"
            >
              <title>
                {point.value.toLocaleString()} kg —{" "}
                {point.date.toLocaleDateString()}
              </title>
            </circle>
          ))}

          {xLabelIndexes.map((index) => {
            const point = points[index];

            return (
              <text
                key={sessions[index].sessionId}
                x={point.x}
                y={height - 10}
                textAnchor="middle"
                fill="currentColor"
                fillOpacity="0.65"
                fontSize="12"
              >
                {point.date.toLocaleDateString(undefined, {
                  day: "numeric",
                  month: "short",
                })}
              </text>
            );
          })}
        </svg>
      </div>

      <p className="mt-2 text-xs text-muted">
        {valueKey === "bestWeight"
          ? "Best completed set · kg"
          : "Completed sets · kg × reps"}
      </p>
    </Card>
  );
}

export function ExerciseProgressCharts({
  sessions,
}: {
  sessions: ProgressSession[];
}) {
  if (sessions.length === 0) {
    return null;
  }

  return (
    <section className="mt-6">
      <div className="mb-4">
        <h3 className="text-lg font-semibold">
          Progress over time
        </h3>
        <p className="mt-1 text-sm text-muted">
          See how your strength and training volume change
          across completed workouts.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ProgressChart
          title="Strength progression"
          description="Your heaviest completed set in each session."
          sessions={sessions}
          valueKey="bestWeight"
        />

        <ProgressChart
          title="Volume progression"
          description="Total weight lifted across completed sets."
          sessions={sessions}
          valueKey="totalVolume"
        />
      </div>
    </section>
  );
}
