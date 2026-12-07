
"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import {
  archiveTrainingGoal,
  createTrainingGoal,
  restoreTrainingGoal,
  updateTrainingGoal,
} from "@/app/goals/actions";

import { Card } from "@/components/ui/Card";

type GoalType =
  | "weekly_workouts"
  | "weekly_sets"
  | "exercise_strength";

type ExerciseOption = {
  id: string;
  name: string;
};

type Goal = {
  id: string;
  type: GoalType;
  title: string;
  targetValue: number;
  exerciseId: string | null;
  exerciseName: string | null;
  isActive: boolean;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  currentValue: number;
  progress: number;
  isCompleted: boolean;
};

type Props = {
  goals: Goal[];
  exercises: ExerciseOption[];
};

const goalTypes: {
  value: GoalType;
  label: string;
  description: string;
}[] = [
  {
    value: "weekly_workouts",
    label: "Weekly workouts",
    description: "Complete a number of workouts each week.",
  },
  {
    value: "weekly_sets",
    label: "Weekly completed sets",
    description: "Reach a completed-set target every week.",
  },
  {
    value: "exercise_strength",
    label: "Exercise strength",
    description: "Reach an estimated one-rep max for an exercise.",
  },
];

function getUnit(type: GoalType) {
  if (type === "weekly_workouts") return "workouts";
  if (type === "weekly_sets") return "sets";
  return "kg estimated 1RM";
}

function formatValue(value: number) {
  return Number.isInteger(value)
    ? value.toLocaleString()
    : value.toFixed(1);
}

export function GoalManager({ goals, exercises }: Props) {
  const router = useRouter();

  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [type, setType] = useState<GoalType>("weekly_workouts");
  const [title, setTitle] = useState("");
  const [targetValue, setTargetValue] = useState("");
  const [exerciseId, setExerciseId] = useState("");
  const [saving, setSaving] = useState(false);
  const [archivingId, setArchivingId] = useState<string | null>(null);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const activeGoals = goals.filter((goal) => goal.isActive);
  const archivedGoals = goals.filter((goal) => !goal.isActive);

  function resetForm() {
    setEditingGoal(null);
    setType("weekly_workouts");
    setTitle("");
    setTargetValue("");
    setExerciseId("");
    setError("");
  }

  function startEditing(goal: Goal) {
    setEditingGoal(goal);
    setType(goal.type);
    setTitle(goal.title);
    setTargetValue(String(goal.targetValue));
    setExerciseId(goal.exerciseId ?? "");
    setError("");
  }

  async function submit() {
    setError("");

    const target = Number(targetValue);

    if (!title.trim()) {
      setError("Give your goal a title.");
      return;
    }

    if (!Number.isFinite(target) || target <= 0) {
      setError("Enter a valid target.");
      return;
    }

    if (
      type === "exercise_strength" &&
      !exerciseId
    ) {
      setError("Choose an exercise.");
      return;
    }

    try {
      setSaving(true);

      if (editingGoal) {
        await updateTrainingGoal(editingGoal.id, {
          title,
          targetValue: target,
          exerciseId: type === "exercise_strength" ? exerciseId : null,
        });
      } else {
        await createTrainingGoal({
          type,
          title,
          targetValue: target,
          exerciseId: type === "exercise_strength" ? exerciseId : null,
        });
      }

      resetForm();
      router.refresh();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function archive(goal: Goal) {
    const confirmed = window.confirm(
      `Archive "${goal.title}"? You can still find it in your goal history.`,
    );

    if (!confirmed) return;

    try {
      setArchivingId(goal.id);
      await archiveTrainingGoal(goal.id);
      router.refresh();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Could not archive this goal.",
      );
    } finally {
      setArchivingId(null);
    }
  }

  async function restore(goal: Goal) {
  try {
    setRestoringId(goal.id);
    await restoreTrainingGoal(goal.id);
    router.refresh();
  } catch (error) {
    setError(
      error instanceof Error
        ? error.message
        : "Could not restore this goal.",
    );
  } finally {
    setRestoringId(null);
  }
}

  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="space-y-8">
        <section>
          <div className="mb-4 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold">
                Active goals
              </h2>
              <p className="mt-1 text-sm text-muted">
                Your current training targets.
              </p>
            </div>

            <span className="text-sm text-muted">
              {activeGoals.length} active
            </span>
          </div>

          {activeGoals.length === 0 ? (
            <Card className="p-6">
              <h3 className="font-semibold">
                Nothing to chase yet.
              </h3>
              <p className="mt-2 text-sm text-muted">
                Create your first goal and give your training
                a clear direction.
              </p>
            </Card>
          ) : (
            <div className="space-y-4">
              {activeGoals.map((goal) => (
                <GoalCard
                  key={goal.id}
                  goal={goal}
                  onEdit={() => startEditing(goal)}
                  onArchive={() => archive(goal)}
                  archiving={archivingId === goal.id}
                />
              ))}
            </div>
          )}
        </section>

        {archivedGoals.length > 0 && (
          <section>
            <div className="mb-4">
              <h2 className="text-xl font-semibold">
                Goal history
              </h2>
              <p className="mt-1 text-sm text-muted">
                Goals you&apos;ve archived. Their records are preserved.
              </p>
            </div>

            <div className="space-y-3">
              {archivedGoals.map((goal) => (
                <Card
                  key={goal.id}
                  className="flex items-center justify-between gap-4 p-5 opacity-75"
                >
                  <div className="min-w-0">
                    <p className="font-medium">{goal.title}</p>
                    <p className="mt-1 text-sm text-muted">
                      {goal.type === "exercise_strength"
                        ? goal.exerciseName ?? "Exercise"
                        : goal.type === "weekly_workouts"
                          ? "Weekly workouts"
                          : "Weekly completed sets"}
                      {" · "}
                      Target: {formatValue(goal.targetValue)}{" "}
                      {getUnit(goal.type)}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <span className="rounded-full border border-border px-3 py-1 text-xs text-muted">
                      Archived
                    </span>

                    <button
                      type="button"
                      onClick={() => restore(goal)}
                      disabled={restoringId === goal.id}
                      className="text-sm font-semibold hover:underline disabled:opacity-50"
                    >
                      {restoringId === goal.id ? "Restoring..." : "Restore"}
                    </button>
                  </div>
                </Card>
              ))}
            </div>
          </section>
        )}
      </div>

      <aside>
        <Card className="p-6">
          <h2 className="text-lg font-semibold">
            {editingGoal ? "Edit goal" : "Create a goal"}
          </h2>

          <p className="mt-1 text-sm text-muted">
            {editingGoal
              ? "Adjust your target."
              : "Choose something meaningful to work toward."}
          </p>

          <div className="mt-5 space-y-4">
            <label className="block text-sm font-medium">
              Goal type

              <select
                value={type}
                disabled={Boolean(editingGoal)}
                onChange={(event) => {
                  setType(event.target.value as GoalType);
                  setExerciseId("");
                }}
                className="mt-2 w-full rounded-xl border border-border bg-background px-3 py-3 text-sm disabled:opacity-60"
              >
                {goalTypes.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>

              <span className="mt-2 block text-xs font-normal text-muted">
                {goalTypes.find((item) => item.value === type)?.description}
              </span>
            </label>

            <label className="block text-sm font-medium">
              Goal name

              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                maxLength={100}
                placeholder={
                  type === "weekly_workouts"
                    ? "Train four times this week"
                    : type === "weekly_sets"
                      ? "Complete 60 sets this week"
                      : "Reach a 100 kg bench press"
                }
                className="mt-2 w-full rounded-xl border border-border bg-background px-3 py-3 text-sm outline-none focus:border-foreground"
              />
            </label>

            {type === "exercise_strength" && (
              <label className="block text-sm font-medium">
                Exercise

                <select
                  value={exerciseId}
                  onChange={(event) => setExerciseId(event.target.value)}
                  className="mt-2 w-full rounded-xl border border-border bg-background px-3 py-3 text-sm"
                >
                  <option value="">Select an exercise</option>

                  {exercises.map((exercise) => (
                    <option key={exercise.id} value={exercise.id}>
                      {exercise.name}
                    </option>
                  ))}
                </select>

                {exercises.length === 0 && (
                  <span className="mt-2 block text-xs font-normal text-muted">
                    No strength exercises are available yet.
                  </span>
                )}
              </label>
            )}

            <label className="block text-sm font-medium">
              Target

              <div className="relative mt-2">
                <input
                  type="number"
                  min="1"
                  step={type === "exercise_strength" ? "0.5" : "1"}
                  value={targetValue}
                  onChange={(event) => setTargetValue(event.target.value)}
                  placeholder="Enter target"
                  className="w-full rounded-xl border border-border bg-background px-3 py-3 pr-28 text-sm outline-none focus:border-foreground"
                />

                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted">
                  {getUnit(type)}
                </span>
              </div>
            </label>
          </div>

          {error && (
            <p className="mt-4 text-sm text-danger" role="alert">
              {error}
            </p>
          )}

          <div className="mt-6 flex gap-3">
            <button
              type="button"
              onClick={submit}
              disabled={
                saving ||
                !title.trim() ||
                !targetValue ||
                (type === "exercise_strength" && !exerciseId)
              }
              className="flex-1 rounded-xl bg-foreground px-4 py-3 text-sm font-semibold text-background disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving
                ? "Saving..."
                : editingGoal
                  ? "Save changes"
                  : "Create goal"}
            </button>

            {editingGoal && (
              <button
                type="button"
                onClick={resetForm}
                disabled={saving}
                className="rounded-xl border border-border px-4 py-3 text-sm font-semibold hover:bg-surface-muted"
              >
                Cancel
              </button>
            )}
          </div>
        </Card>
      </aside>
    </div>
  );
}

function GoalCard({
  goal,
  onEdit,
  onArchive,
  archiving,
}: {
  goal: Goal;
  onEdit: () => void;
  onArchive: () => void;
  archiving: boolean;
}) {
  const isWeekly = goal.type !== "exercise_strength";
  const unit = getUnit(goal.type);

  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold">{goal.title}</h3>

            {goal.isCompleted && (
              <span className="rounded-full bg-foreground px-2.5 py-1 text-xs font-semibold text-background">
                Target reached
              </span>
            )}
          </div>

          <p className="mt-1 text-sm text-muted">
            {goal.type === "exercise_strength"
              ? goal.exerciseName ?? "Strength exercise"
              : goal.type === "weekly_workouts"
                ? "Weekly workout target"
                : "Weekly completed-set target"}
            {isWeekly ? " · Resets every Monday" : " · All-time best"}
          </p>
        </div>

        <div className="flex shrink-0 gap-3">
          <button
            type="button"
            onClick={onEdit}
            className="text-sm font-semibold hover:underline"
          >
            Edit
          </button>

          <button
            type="button"
            onClick={onArchive}
            disabled={archiving}
            className="text-sm font-semibold text-muted hover:text-danger disabled:opacity-50"
          >
            {archiving ? "..." : "Archive"}
          </button>
        </div>
      </div>

      <div className="mt-6 flex items-end justify-between gap-4">
        <div>
          <p className="text-3xl font-semibold tabular-nums">
            {formatValue(goal.currentValue)}
            <span className="ml-1 text-base font-normal text-muted">
              / {formatValue(goal.targetValue)}
            </span>
          </p>

          <p className="mt-1 text-xs text-muted">{unit}</p>
        </div>

        <p className="text-sm font-semibold tabular-nums">
          {Math.round(goal.progress)}%
        </p>
      </div>

      <div
        className="mt-4 h-2 overflow-hidden rounded-full bg-surface-muted"
        role="progressbar"
        aria-valuenow={Math.round(goal.progress)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${goal.title} progress`}
      >
        <div
          className="h-full rounded-full bg-foreground transition-all"
          style={{ width: `${goal.progress}%` }}
        />
      </div>
    </Card>
  );
}
