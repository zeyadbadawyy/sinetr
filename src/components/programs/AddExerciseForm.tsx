"use client";

import { useState } from "react";

import { addExerciseToWorkout } from "@/app/programs/[id]/actions";
import { ActionError } from "@/components/ui/ActionError";

type Exercise = {
  id: string;
  name: string;
};

type Props = {
  programId: string;
  workoutId: string;
  exercises: Exercise[];
};

export function AddExerciseForm({
  programId,
  workoutId,
  exercises,
}: Props) {
  const [exerciseId, setExerciseId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (!exerciseId) {
      return;
    }

    try {
      setLoading(true);
      setError(null);

      await addExerciseToWorkout(programId, workoutId, exerciseId);
      setExerciseId("");
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Could not add this exercise. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-6">
      <div className="flex gap-3">
        <select
          value={exerciseId}
          onChange={(event) => setExerciseId(event.target.value)}
          className="flex-1 rounded-xl border border-border bg-background px-4 py-3 text-sm"
        >
          <option value="">Select exercise</option>

          {exercises.map((exercise) => (
            <option key={exercise.id} value={exercise.id}>
              {exercise.name}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={submit}
          disabled={loading || !exerciseId}
          className="rounded-xl bg-foreground px-4 py-3 text-sm font-semibold text-background disabled:opacity-50"
        >
          {loading ? "Adding..." : "Add"}
        </button>
      </div>

      <ActionError message={error} />
    </div>
  );
}
