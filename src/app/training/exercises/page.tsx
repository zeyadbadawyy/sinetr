import Link from "next/link";

import { AppShell } from "@/components/layout/AppShell";
import { Card } from "@/components/ui/Card";
import { getPublicExercises } from "@/lib/db/queries/exercises";

type ExercisesPageProps = {
  searchParams: Promise<{
    q?: string;
  }>;
};

export const dynamic = "force-dynamic";

export default async function ExercisesPage({
  searchParams,
}: ExercisesPageProps) {
  const { q = "" } = await searchParams;
  const search = q.trim();
  const exercises = await getPublicExercises(search);

  return (
    <AppShell>
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div>
          <p className="text-sm font-medium text-muted">Training</p>

          <h1 className="mt-2 text-4xl font-semibold tracking-tight">
            Exercise library
          </h1>

          <p className="mt-4 max-w-2xl text-muted">
            Explore the movements that power your training.
          </p>
        </div>

        <form
          action="/training/exercises"
          method="GET"
          className="mt-8 flex max-w-2xl flex-col gap-3 sm:flex-row"
        >
          <label className="sr-only" htmlFor="exercise-search">
            Search exercises by name
          </label>

          <input
            id="exercise-search"
            type="search"
            name="q"
            defaultValue={search}
            placeholder="Search exercises by name..."
            className="min-w-0 flex-1 rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-foreground"
          />

          <button
            type="submit"
            className="rounded-xl bg-foreground px-5 py-3 text-sm font-semibold text-background transition-opacity hover:opacity-90"
          >
            Search
          </button>

          {search && (
            <Link
              href="/training/exercises"
              className="rounded-xl border border-border bg-surface px-5 py-3 text-center text-sm font-semibold transition-colors hover:bg-surface-muted"
            >
              Clear
            </Link>
          )}
        </form>

        {exercises.length === 0 ? (
          <Card className="mt-8 p-10 text-center">
            <h2 className="text-lg font-semibold">
              {search ? "No exercises found." : "No exercises available yet."}
            </h2>
            <p className="mt-2 text-sm text-muted">
              {search
                ? `No exercise names matched “${search}”. Try another search.`
                : "The exercise library is waiting for its first movements."}
            </p>
          </Card>
        ) : (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {exercises.map((exercise) => (
              <Link
                key={exercise.id}
                href={`/training/exercises/${exercise.slug}`}
              >
                <Card className="h-full p-6 transition-transform hover:-translate-y-0.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                    {exercise.equipment}
                  </p>

                  <h2 className="mt-3 text-lg font-semibold">
                    {exercise.name}
                  </h2>

                  <p className="mt-2 text-sm leading-6 text-muted">
                    {exercise.description}
                  </p>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </main>
    </AppShell>
  );
}
