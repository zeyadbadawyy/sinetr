
import { AppShell } from "@/components/layout/AppShell";
import { ExerciseTrends } from "@/components/insights/ExerciseTrends";
import { TrainingInsightsCharts } from "@/components/insights/TrainingInsightsCharts";
import { TrainingObservations } from "@/components/insights/TrainingObservations";
import { Card } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";

import { requireUser } from "@/lib/auth/require-user";
import { getTrainingInsights } from "@/lib/db/queries/training-insights";

function formatNumber(value: number) {
  return Math.round(value).toLocaleString();
}

function StatCard({
  label,
  value,
  description,
}: {
  label: string;
  value: string;
  description: string;
}) {
  return (
    <Card className="p-5">
      <p className="text-sm text-muted">{label}</p>

      <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums">
        {value}
      </p>

      <p className="mt-2 text-xs text-muted">{description}</p>
    </Card>
  );
}

export default async function InsightsPage() {
  const user = await requireUser();
  const insights = await getTrainingInsights(user.id);

  return (
    <AppShell>
      <Container className="py-10">
        <header>
          <p className="text-sm font-medium text-muted">
            Understand your progress
          </p>

          <h1 className="mt-2 text-4xl font-semibold tracking-tight">
            Training Insights
          </h1>

          <p className="mt-3 max-w-2xl text-muted">
            Your training history, translated into meaningful patterns.
            See your consistency, workload, and exercise performance
            over time.
          </p>
        </header>

        <section className="mt-8">
          <div className="mb-4">
            <h2 className="text-xl font-semibold">Training overview</h2>

            <p className="mt-1 text-sm text-muted">
              Your overall activity and your most recent 12 weeks.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Total workouts"
              value={formatNumber(insights.totalWorkouts)}
              description="All completed workouts"
            />

            <StatCard
              label="Completed sets"
              value={formatNumber(insights.totalCompletedSets)}
              description="All completed sets"
            />

            <StatCard
              label="Weekly average"
              value={insights.averageWorkoutsPerWeek.toFixed(1)}
              description="Average per tracked week · 12-week window"
            />

            <StatCard
              label="Active weeks"
              value={`${insights.activeWeeks}/12`}
              description="Weeks with at least one workout"
            />
          </div>
        </section>

        <section className="mt-10">
          <div className="mb-4">
            <h2 className="text-xl font-semibold">Your training patterns</h2>

            <p className="mt-1 text-sm text-muted">
              A week-by-week look at your consistency and strength workload.
            </p>
          </div>

          <TrainingInsightsCharts weeklyData={insights.weeklyData} />

          <Card className="mt-4 flex flex-col gap-2 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-medium">12-week strength volume</p>

              <p className="mt-1 text-sm text-muted">
                Combined weight × reps from completed strength sets.
              </p>
            </div>

            <p className="text-2xl font-semibold tabular-nums">
              {formatNumber(insights.totalStrengthVolume)}{" "}
              <span className="text-sm font-normal text-muted">kg</span>
            </p>
          </Card>
        </section>

        <div className="mt-10">
          <TrainingObservations
            weeklyData={insights.weeklyData}
            exerciseTrends={insights.exerciseTrends}
          />
        </div>

        <div className="mt-10">
          <ExerciseTrends trends={insights.exerciseTrends} />
        </div>

        {insights.totalWorkouts === 0 && (
          <Card className="mt-8 p-6">
            <h2 className="font-semibold">Your journey starts here.</h2>

            <p className="mt-2 text-sm text-muted">
              Complete your first workout and Sinetr will start building
              your training insights automatically.
            </p>
          </Card>
        )}
      </Container>
    </AppShell>
  );
}
