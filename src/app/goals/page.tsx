
import { and, asc, eq, or } from "drizzle-orm";

import { requireUser } from "@/lib/auth/require-user";
import { db } from "@/lib/db";
import { getTrainingGoals } from "@/lib/db/queries/training-goals";
import { exercises } from "@/lib/db/schema";

import { AppShell } from "@/components/layout/AppShell";
import { Container } from "@/components/ui/Container";
import { GoalManager } from "@/components/goals/GoalManager";

export default async function GoalsPage() {
  const user = await requireUser();

  const [goals, strengthExercises] = await Promise.all([
    getTrainingGoals(user.id),

    db
      .select({
        id: exercises.id,
        name: exercises.name,
      })
      .from(exercises)
      .where(
        and(
          eq(exercises.category, "strength"),
          or(
            eq(exercises.isPublic, true),
            eq(exercises.createdBy, user.id),
          ),
        ),
      )
      .orderBy(asc(exercises.name)),
  ]);

  const activeGoals = goals.filter((goal) => goal.isActive);
  const completedGoals = activeGoals.filter((goal) => goal.isCompleted);

  return (
    <AppShell>
      <Container className="py-10">
        <header>
          <p className="text-sm font-medium text-muted">
            Set your direction
          </p>

          <h1 className="mt-2 text-4xl font-semibold tracking-tight">
            Training Goals
          </h1>

          <p className="mt-3 max-w-2xl text-muted">
            Turn your training data into clear targets. Track your
            weekly consistency, completed work, and exercise strength.
          </p>
        </header>

        <section className="mt-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-border bg-surface p-5">
            <p className="text-sm text-muted">Active goals</p>
            <p className="mt-2 text-3xl font-semibold tabular-nums">
              {activeGoals.length}
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-5">
            <p className="text-sm text-muted">Targets reached</p>
            <p className="mt-2 text-3xl font-semibold tabular-nums">
              {completedGoals.length}
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-5">
            <p className="text-sm text-muted">Archived goals</p>
            <p className="mt-2 text-3xl font-semibold tabular-nums">
              {goals.length - activeGoals.length}
            </p>
          </div>
        </section>

        <GoalManager
          goals={goals}
          exercises={strengthExercises}
        />
      </Container>
    </AppShell>
  );
}
