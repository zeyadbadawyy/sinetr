
import { Card } from "@/components/ui/Card";

type WeeklyData = {
  weekStart: Date;
  weekKey: string;
  workouts: number;
  completedSets: number;
  strengthVolume: number;
};

type ExerciseTrend = {
  exerciseId: string;
  exerciseName: string;
  sessionCount: number;
  latestEstimatedOneRepMax: number;
  latestSessionDate: Date;
  changePercent: number | null;
  status: "improving" | "declining" | "steady" | "insufficient_data";
};

function sum(values: number[]) {
  return values.reduce((total, value) => total + value, 0);
}

function formatChange(current: number, previous: number) {
  if (previous === 0) {
    return current > 0 ? "New activity" : "No activity";
  }

  const change = ((current - previous) / previous) * 100;

  if (Math.abs(change) < 1) {
    return "About the same";
  }

  return `${change > 0 ? "+" : ""}${change.toFixed(1)}%`;
}

export function TrainingObservations({
  weeklyData,
  exerciseTrends,
}: {
  weeklyData: WeeklyData[];
  exerciseTrends: ExerciseTrend[];
}) {
  // Exclude the current, incomplete week from comparisons.
  const previousFourWeeks = weeklyData.slice(-9, -5);
  const recentFourWeeks = weeklyData.slice(-5, -1);

  const previousWorkouts = sum(
    previousFourWeeks.map((week) => week.workouts),
  );

  const recentWorkouts = sum(
    recentFourWeeks.map((week) => week.workouts),
  );

  const previousVolume = sum(
    previousFourWeeks.map((week) => week.strengthVolume),
  );

  const recentVolume = sum(
    recentFourWeeks.map((week) => week.strengthVolume),
  );

  const activeWeeks = recentFourWeeks.filter(
    (week) => week.workouts > 0,
  ).length;

  const improving = exerciseTrends.filter(
    (exercise) => exercise.status === "improving",
  );

  const declining = exerciseTrends.filter(
    (exercise) => exercise.status === "declining",
  );

  const hasWorkoutHistory =
    recentWorkouts > 0 || previousWorkouts > 0;

  const hasStrengthHistory =
    recentVolume > 0 || previousVolume > 0;

  if (
    !hasWorkoutHistory &&
    !hasStrengthHistory &&
    exerciseTrends.length === 0
  ) {
    return (
      <Card className="p-6">
        <h3 className="font-semibold">
          Your insights are taking shape.
        </h3>

        <p className="mt-2 text-sm text-muted">
          Complete more workouts to unlock observations about
          your consistency, training workload, and exercise
          performance.
        </p>
      </Card>
    );
  }

  return (
    <section>
      <div className="mb-4">
        <h2 className="text-xl font-semibold">
          What your training tells us
        </h2>

        <p className="mt-1 text-sm text-muted">
          Comparisons use the last four completed weeks
          against the four weeks before them.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="p-5">
          <p className="text-sm font-medium text-muted">
            Training consistency
          </p>

          <p className="mt-3 text-2xl font-semibold">
            {activeWeeks} of 4 weeks
          </p>

          <p className="mt-2 text-sm text-muted">
            {activeWeeks === 4
              ? "You've trained in every one of the last four completed weeks. Keep building on that consistency."
              : activeWeeks > 0
                ? `You've trained in ${activeWeeks} of the last four completed weeks. Aim for a routine you can maintain.`
                : "No completed workouts were recorded in the last four completed weeks."}
          </p>

          {hasWorkoutHistory && (
            <p className="mt-3 text-xs font-medium text-muted">
              {recentWorkouts} recent workouts ·{" "}
              {previousWorkouts} in the preceding four weeks
            </p>
          )}
        </Card>

        <Card className="p-5">
          <p className="text-sm font-medium text-muted">
            Strength workload
          </p>

          <p className="mt-3 text-2xl font-semibold">
            {formatChange(recentVolume, previousVolume)}
          </p>

          <p className="mt-2 text-sm text-muted">
            {!hasStrengthHistory
              ? "No weighted strength volume was recorded in these eight completed weeks."
              : previousVolume === 0
                ? "You've started recording strength training volume. Keep logging completed sets to establish a baseline."
                : recentVolume > previousVolume
                  ? "Your recorded strength volume is higher than in the preceding four weeks."
                  : recentVolume < previousVolume
                    ? "Your recorded strength volume is lower than in the preceding four weeks. Consider your training schedule and recovery before making changes."
                    : "Your recorded strength volume is approximately unchanged compared with the preceding four weeks."}
          </p>

          {hasStrengthHistory && (
            <p className="mt-3 text-xs font-medium text-muted">
              {Math.round(recentVolume).toLocaleString()} kg recently ·{" "}
              {Math.round(previousVolume).toLocaleString()} kg previously
            </p>
          )}
        </Card>

        <Card className="p-5">
          <p className="text-sm font-medium text-muted">
            Exercise improvements
          </p>

          <p className="mt-3 text-2xl font-semibold">
            {improving.length} improving
          </p>

          <p className="mt-2 text-sm text-muted">
            {improving.length > 0
              ? improving
                  .slice(0, 3)
                  .map((exercise) => exercise.exerciseName)
                  .join(", ") +
                " show positive estimated strength trends."
              : "No exercises currently meet the improving threshold. More recorded sessions will help establish trends."}
          </p>

          <p className="mt-3 text-xs font-medium text-muted">
            Based on the exercises currently shown below.
          </p>
        </Card>

        <Card className="p-5">
          <p className="text-sm font-medium text-muted">
            Exercises to keep an eye on
          </p>

          <p className="mt-3 text-2xl font-semibold">
            {declining.length} declining
          </p>

          <p className="mt-2 text-sm text-muted">
            {declining.length > 0
              ? declining
                  .slice(0, 3)
                  .map((exercise) => exercise.exerciseName)
                  .join(", ") +
                " show lower estimated strength compared with earlier sessions. Review your performance and recovery."
              : "No declining trends detected in the exercises with enough history to compare."}
          </p>

          <p className="mt-3 text-xs font-medium text-muted">
            A declining signal isn&apos;t automatically a problem.
          </p>
        </Card>
      </div>
    </section>
  );
}
