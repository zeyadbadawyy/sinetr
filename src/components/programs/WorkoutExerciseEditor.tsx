"use client";

import { useState } from "react";

import {
  moveWorkoutExercise,
  removeExerciseFromWorkout,
  updateWorkoutExercise,
} from "@/app/programs/[id]/actions";
import { ActionError } from "@/components/ui/ActionError";

type Props = {
  programId: string;
  id: string;
  name: string;
  targetSets: number;
  targetRepsMin: number | null;
  targetRepsMax: number | null;
  restSeconds: number | null;
  isFirst: boolean;
  isLast: boolean;
};

export function WorkoutExerciseEditor({
  programId,
  id,
  name,
  targetSets,
  targetRepsMin,
  targetRepsMax,
  restSeconds,
  isFirst,
  isLast,
}: Props) {
  const [editing, setEditing] = useState(false);
  const [moving, setMoving] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [sets, setSets] = useState(String(targetSets));
  const [minReps, setMinReps] = useState(
    targetRepsMin !== null ? String(targetRepsMin) : "",
  );
  const [maxReps, setMaxReps] = useState(
    targetRepsMax !== null ? String(targetRepsMax) : "",
  );
  const [rest, setRest] = useState(
    restSeconds !== null ? String(restSeconds) : "",
  );

  function cancel() {
    setSets(String(targetSets));
    setMinReps(targetRepsMin !== null ? String(targetRepsMin) : "");
    setMaxReps(targetRepsMax !== null ? String(targetRepsMax) : "");
    setRest(restSeconds !== null ? String(restSeconds) : "");
    setError(null);
    setEditing(false);
  }

  async function save() {
    try {
      setSaving(true);
      setError(null);

      await updateWorkoutExercise(programId, id, {
        targetSets: Number(sets),
        targetRepsMin: minReps ? Number(minReps) : null,
        targetRepsMax: maxReps ? Number(maxReps) : null,
        restSeconds: rest ? Number(rest) : null,
      });

      setEditing(false);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Could not save this exercise. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function move(direction: "up" | "down") {
    try {
      setMoving(true);
      setError(null);
      await moveWorkoutExercise(programId, id, direction);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Could not reorder this exercise. Please try again.",
      );
    } finally {
      setMoving(false);
    }
  }

  async function remove() {
    if (!window.confirm(`Remove ${name}?`)) {
      return;
    }

    try {
      setDeleting(true);
      setError(null);
      await removeExerciseFromWorkout(programId, id);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Could not remove this exercise. Please try again.",
      );
    } finally {
      setDeleting(false);
    }
  }

  if (!editing) {
    return (
      <div className="py-5">
        <div className="flex items-center justify-between gap-6">
          <div className="flex min-w-0 items-center gap-4">
            <div className="flex shrink-0 flex-col gap-1">
              <button
                type="button"
                onClick={() => move("up")}
                disabled={moving || deleting || isFirst}
                aria-label={`Move ${name} up`}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-base font-semibold text-foreground transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-25"
              >
                ↑
              </button>

              <button
                type="button"
                onClick={() => move("down")}
                disabled={moving || deleting || isLast}
                aria-label={`Move ${name} down`}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-base font-semibold text-foreground transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-25"
              >
                ↓
              </button>
            </div>

            <div className="min-w-0">
              <p className="font-medium">{name}</p>
              <p className="mt-1 text-sm text-muted">
                {targetSets} sets
                {targetRepsMin !== null && targetRepsMax !== null
                  ? ` · ${targetRepsMin}-${targetRepsMax} reps`
                  : ""}
                {restSeconds !== null ? ` · ${restSeconds}s rest` : ""}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-4">
            <button
              type="button"
              onClick={() => {
                setError(null);
                setEditing(true);
              }}
              className="text-sm font-semibold hover:underline"
            >
              Edit
            </button>

            <button
              type="button"
              onClick={remove}
              disabled={deleting || moving}
              className="text-sm text-danger hover:underline disabled:opacity-50"
            >
              {deleting ? "Removing..." : "Remove"}
            </button>
          </div>
        </div>

        <ActionError message={error} />
      </div>
    );
  }

  return (
    <div className="py-5">
      <p className="font-medium">{name}</p>
      <p className="mt-1 text-xs text-muted">Configure this movement.</p>

      <div className="mt-5 grid gap-4 sm:grid-cols-4">
        <label className="text-sm font-medium">
          Sets
          <input
            type="number"
            min="1"
            value={sets}
            onChange={(event) => setSets(event.target.value)}
            className="mt-2 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm font-normal"
          />
        </label>

        <label className="text-sm font-medium">
          Min reps
          <input
            type="number"
            min="1"
            value={minReps}
            onChange={(event) => setMinReps(event.target.value)}
            className="mt-2 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm font-normal"
          />
        </label>

        <label className="text-sm font-medium">
          Max reps
          <input
            type="number"
            min="1"
            value={maxReps}
            onChange={(event) => setMaxReps(event.target.value)}
            className="mt-2 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm font-normal"
          />
        </label>

        <label className="text-sm font-medium">
          Rest (seconds)
          <input
            type="number"
            min="0"
            value={rest}
            onChange={(event) => setRest(event.target.value)}
            className="mt-2 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm font-normal"
          />
        </label>
      </div>

      <ActionError message={error} />

      <div className="mt-4 flex gap-3">
        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="rounded-xl bg-foreground px-4 py-2 text-sm font-semibold text-background disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save"}
        </button>

        <button
          type="button"
          onClick={cancel}
          disabled={saving}
          className="rounded-xl border border-border bg-surface px-4 py-2 text-sm font-semibold hover:bg-surface-muted"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
