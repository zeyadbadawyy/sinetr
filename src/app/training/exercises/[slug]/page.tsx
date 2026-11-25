import { notFound } from "next/navigation";

import { AppShell } from "@/components/layout/AppShell";
import { Card } from "@/components/ui/Card";
import { ExerciseProgressCharts } from "@/components/exercises/ExerciseProgressCharts";

import { getUser } from "@/lib/auth/get-user";
import { getExerciseBySlug } from "@/lib/db/queries/exercises";
import { getExerciseProgress } from "@/lib/db/queries/exercise-progress";

type ExercisePageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export default async function ExercisePage({
  params,
}: ExercisePageProps) {
  const { slug } = await params;

  const exercise = await getExerciseBySlug(slug);

  if (!exercise) {
    notFound();
  }

  const user = await getUser();

  const progress = user
    ? await getExerciseProgress(user.id, exercise.id)
    : [];

  const primaryMuscles = exercise.muscles.filter(
    (muscle) => muscle.isPrimary,
  );

  const secondaryMuscles = exercise.muscles.filter(
    (muscle) => !muscle.isPrimary,
  );

  const bestWeight = progress.reduce(
    (best, session) =>
      Math.max(best, session.bestWeight),
    0,
  );

  const totalVolume = progress.reduce(
    (total, session) => total + session.totalVolume,
    0,
  );

  return (
    <AppShell>
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <p className="text-sm font-medium capitalize text-muted">
          {exercise.equipment} · {exercise.category}
        </p>

        <h1 className="mt-2 text-4xl font-semibold tracking-tight">
          {exercise.name}
        </h1>

        <p className="mt-5 text-lg leading-8 text-muted">
          {exercise.description}
        </p>

        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          <Card className="p-6">
            <p className="text-sm font-medium text-muted">
              Primary muscles
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              {primaryMuscles.map((muscle) => (
                <span
                  key={muscle.id}
                  className="rounded-lg bg-surface-muted px-3 py-1.5 text-sm capitalize"
                >
                  {muscle.muscle.replace("_", " ")}
                </span>
              ))}
            </div>
          </Card>

          <Card className="p-6">
            <p className="text-sm font-medium text-muted">
              Secondary muscles
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              {secondaryMuscles.map((muscle) => (
                <span
                  key={muscle.id}
                  className="rounded-lg bg-surface-muted px-3 py-1.5 text-sm capitalize"
                >
                  {muscle.muscle.replace("_", " ")}
                </span>
              ))}
            </div>
          </Card>
        </div>

        <Card className="mt-4 p-6">
          <p className="text-sm font-medium text-muted">
            Instructions
          </p>

          <p className="mt-4 leading-8">
            {exercise.instructions}
          </p>
        </Card>

        {/* Exercise Progress */}
        <section className="mt-12">
          <div>
            <p className="text-sm font-medium text-muted">
              Your fitness journey
            </p>

            <h2 className="mt-2 text-2xl font-semibold tracking-tight">
              Exercise Progress
            </h2>

            <p className="mt-2 text-sm text-muted">
              Track how your performance changes over time.
            </p>
          </div>

          {!user ? (
            <Card className="mt-5 p-6">
              <p className="text-sm text-muted">
                Sign in to see your personal performance history.
              </p>
            </Card>
          ) : progress.length === 0 ? (
            <Card className="mt-5 p-8">
              <h3 className="font-semibold">
                Your progress starts here.
              </h3>

              <p className="mt-2 text-sm text-muted">
                Complete a workout containing this exercise,
                and your performance will appear here.
              </p>
            </Card>
          ) : (
            <>
              <div className="mt-5 grid gap-4 sm:grid-cols-3">
                <Card className="p-5">
                  <p className="text-sm text-muted">
                    Personal best
                  </p>

                  <p className="mt-2 text-2xl font-semibold">
                    {bestWeight.toLocaleString()} kg
                  </p>
                </Card>

                <Card className="p-5">
                  <p className="text-sm text-muted">
                    Sessions
                  </p>

                  <p className="mt-2 text-2xl font-semibold">
                    {progress.length}
                  </p>
                </Card>

                <Card className="p-5">
                  <p className="text-sm text-muted">
                    Total volume
                  </p>

                  <p className="mt-2 text-2xl font-semibold">
                    {Math.round(totalVolume).toLocaleString()} kg
                  </p>
                </Card>
              </div>

              <ExerciseProgressCharts sessions={progress} />
              
              <Card className="mt-5 p-6">
                <h3 className="font-semibold">
                  Performance history
                </h3>

                <div className="mt-5 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-border text-muted">
                        <th className="pb-3 pr-4 font-medium">
                          Date
                        </th>

                        <th className="pb-3 pr-4 font-medium">
                          Best set
                        </th>

                        <th className="pb-3 pr-4 font-medium">
                          Volume
                        </th>

                        <th className="pb-3 font-medium">
                          Sets
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {[...progress].reverse().map((session) => (
                        <tr
                          key={session.sessionId}
                          className="border-b border-border last:border-0"
                        >
                          <td className="py-4 pr-4">
                            {new Date(
                              session.completedAt,
                            ).toLocaleDateString(undefined, {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </td>

                          <td className="py-4 pr-4 font-medium">
                            {session.bestWeight} kg ×{" "}
                            {session.bestSetReps}
                          </td>

                          <td className="py-4 pr-4">
                            {Math.round(
                              session.totalVolume,
                            ).toLocaleString()}{" "}
                            kg
                          </td>

                          <td className="py-4">
                            {session.completedSets}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </>
          )}
        </section>
      </main>
    </AppShell>
  );
}