
import { Card } from "@/components/ui/Card";

type WeeklyData = {
  weekStart: Date;
  weekKey: string;
  workouts: number;
  completedSets: number;
  strengthVolume: number;
};

function WeeklyChart({
  title,
  description,
  data,
  valueKey,
  suffix,
}: {
  title: string;
  description: string;
  data: WeeklyData[];
  valueKey: "workouts" | "strengthVolume";
  suffix: string;
}) {
  const values = data.map((week) => week[valueKey]);
  const maxValue = Math.max(...values, 1);

  const width = 720;
  const height = 260;
  const padding = { top: 20, right: 12, bottom: 48, left: 12 };

  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;
  const slotWidth = chartWidth / Math.max(data.length, 1);
  const barWidth = Math.min(34, slotWidth * 0.55);

  return (
    <Card className="p-5 sm:p-6">
      <div>
        <h3 className="font-semibold">{title}</h3>
        <p className="mt-1 text-sm text-muted">{description}</p>
      </div>

      <div className="mt-6 w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full overflow-visible"
          role="img"
          aria-label={title}
        >
          {[0, 1, 2, 3].map((tick) => {
            const y = padding.top + (tick / 3) * chartHeight;
            const value = maxValue * (1 - tick / 3);

            return (
              <g key={tick}>
                <line
                  x1={padding.left}
                  x2={width - padding.right}
                  y1={y}
                  y2={y}
                  stroke="currentColor"
                  strokeOpacity="0.12"
                  strokeDasharray="4 5"
                />
                <text
                  x={padding.left}
                  y={y - 6}
                  fill="currentColor"
                  fillOpacity="0.6"
                  fontSize="11"
                >
                  {value.toLocaleString(undefined, {
                    maximumFractionDigits: 0,
                  })}
                </text>
              </g>
            );
          })}

          {data.map((week, index) => {
            const value = week[valueKey];
            const barHeight = (value / maxValue) * chartHeight;
            const x =
              padding.left + index * slotWidth + (slotWidth - barWidth) / 2;
            const y = padding.top + chartHeight - barHeight;

            return (
              <g key={week.weekKey}>
                <rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={Math.max(barHeight, value > 0 ? 2 : 0)}
                  rx="5"
                  fill="currentColor"
                  className="text-blue-500"
                  fillOpacity="0.8"
                >
                  <title>
                    {value.toLocaleString()} {suffix} —{" "}
                    {week.weekStart.toLocaleDateString(undefined, {
                      day: "numeric",
                      month: "short",
                    })}
                  </title>
                </rect>

                {index % 2 === 0 && (
                  <text
                    x={x + barWidth / 2}
                    y={height - 12}
                    textAnchor="middle"
                    fill="currentColor"
                    fillOpacity="0.65"
                    fontSize="11"
                  >
                    {week.weekStart.toLocaleDateString(undefined, {
                      day: "numeric",
                      month: "short",
                    })}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </Card>
  );
}

export function TrainingInsightsCharts({
  weeklyData,
}: {
  weeklyData: WeeklyData[];
}) {
  return (
    <section className="grid gap-4 lg:grid-cols-2">
      <WeeklyChart
        title="Workout consistency"
        description="Completed workouts each week over the last 12 weeks."
        data={weeklyData}
        valueKey="workouts"
        suffix="workouts"
      />

      <WeeklyChart
        title="Strength training volume"
        description="Total completed weight × reps per week."
        data={weeklyData}
        valueKey="strengthVolume"
        suffix="kg"
      />
    </section>
  );
}
