"use client";

import { useEffect, useState } from "react";

import { saveWorkoutSet } from "@/app/workout/[sessionId]/actions";

type LoggedSet = {
  setNumber: number;
  weight: string | null;
  reps: number | null;
  rir: number | null;
  completed: boolean;
};

type LastSet = {
  setNumber: number;
  weight: string | null;
  reps: number | null;
  rir: number | null;
};

type Props = {
  sessionId: string;
  exerciseId: string;
  name: string;
  targetSets: number;
  targetRepsMin: number | null;
  targetRepsMax: number | null;
  restSeconds: number | null;
  loggedSets: LoggedSet[];
  lastSets: LastSet[];
};

export function LiveExerciseCard({
  sessionId,
  exerciseId,
  name,
  targetSets,
  targetRepsMin,
  targetRepsMax,
  restSeconds,
  loggedSets,
  lastSets,
}: Props) {
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);

  useEffect(() => {
    if (remainingSeconds === null || remainingSeconds <= 0) {
      return;
    }

    const interval = window.setInterval(() => {
      setRemainingSeconds((current) =>
        current === null || current <= 1 ? 0 : current - 1,
      );
    }, 1000);

    return () => window.clearInterval(interval);
  }, [remainingSeconds]);

  const timerLabel =
    remainingSeconds === null
      ? ""
      : `${Math.floor(remainingSeconds / 60)}:${String(
          remainingSeconds % 60,
        ).padStart(2, "0")}`;

  return (
    <section className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
      <div>
        <h2 className="text-xl font-semibold">{name}</h2>

        <div className="mt-3 flex flex-wrap gap-2 text-sm text-muted">
          <span>
            {targetSets} sets
            {targetRepsMin !== null && targetRepsMax !== null
              ? ` · ${targetRepsMin}–${targetRepsMax} reps`
              : ""}
          </span>

          {restSeconds !== null && <span>· Rest {restSeconds}s</span>}
        </div>
      </div>

      <div className="mt-6 border-t border-border pt-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted">
          Last time
        </p>

        {lastSets.length === 0 ? (
          <p className="mt-3 text-sm text-muted">
            No previous performance yet.
          </p>
        ) : (
          <div className="mt-3 space-y-2">
            {lastSets.map((set) => (
              <div
                key={set.setNumber}
                className="flex flex-wrap items-center gap-3 text-sm"
              >
                <span className="w-12 text-muted">Set {set.setNumber}</span>
                <span className="font-medium">{set.weight ?? "—"} kg</span>
                <span className="text-muted">×</span>
                <span className="font-medium">{set.reps ?? "—"} reps</span>
                {set.rir !== null && (
                  <span className="text-muted">
                    RIR {set.rir} · RPE {10 - set.rir}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-6 border-t border-border pt-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted">
          Today
        </p>

        <div className="mt-4 space-y-3">
          {Array.from({ length: targetSets }).map((_, index) => {
            const setNumber = index + 1;
            const existing = loggedSets.find(
              (set) => set.setNumber === setNumber,
            );

            return (
              <WorkoutSetRow
                key={setNumber}
                sessionId={sessionId}
                exerciseId={exerciseId}
                setNumber={setNumber}
                initialWeight={existing?.weight ?? ""}
                initialReps={existing?.reps ?? null}
                initialRir={existing?.rir ?? null}
                initiallyCompleted={existing?.completed ?? false}
                onSetSaved={() => {
                  if (restSeconds !== null && restSeconds > 0) {
                    setRemainingSeconds(restSeconds);
                  }
                }}
              />
            );
          })}
        </div>

        {remainingSeconds !== null && (
          <div className="mt-4 flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm">
            <p className="font-medium tabular-nums">
              {remainingSeconds === 0
                ? "Rest complete"
                : `Rest timer · ${timerLabel}`}
            </p>

            <div className="flex items-center gap-3">
              {remainingSeconds === 0 && restSeconds !== null && restSeconds > 0 && (
                <button
                  type="button"
                  onClick={() => setRemainingSeconds(restSeconds)}
                  className="font-medium hover:underline"
                >
                  Restart
                </button>
              )}
              <button
                type="button"
                onClick={() => setRemainingSeconds(null)}
                className="text-muted hover:text-foreground"
              >
                {remainingSeconds === 0 ? "Dismiss" : "Skip"}
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

type WorkoutSetRowProps = {
  sessionId: string;
  exerciseId: string;
  setNumber: number;
  initialWeight: string;
  initialReps: number | null;
  initialRir: number | null;
  initiallyCompleted: boolean;
  onSetSaved: () => void;
};

function WorkoutSetRow({
  sessionId,
  exerciseId,
  setNumber,
  initialWeight,
  initialReps,
  initialRir,
  initiallyCompleted,
  onSetSaved,
}: WorkoutSetRowProps) {
  const [weight, setWeight] = useState(initialWeight);
  const [reps, setReps] = useState(
    initialReps === null ? "" : String(initialReps),
  );
  const [rir, setRir] = useState(
    initialRir === null ? "" : String(initialRir),
  );
  const [saving, setSaving] = useState(false);
  const [completed, setCompleted] = useState(initiallyCompleted);
  const [error, setError] = useState("");

  async function completeSet() {
    const parsedReps = reps.trim() === "" ? null : Number(reps);
    const parsedRir = rir === "" ? null : Number(rir);

    if (
      parsedReps !== null &&
      (!Number.isInteger(parsedReps) || parsedReps < 0)
    ) {
      setError("Enter a valid number of reps.");
      return;
    }

    if (
      parsedRir !== null &&
      (!Number.isInteger(parsedRir) || parsedRir < 0 || parsedRir > 5)
    ) {
      setError("RIR must be between 0 and 5.");
      return;
    }

    setError("");

    try {
      setSaving(true);

      await saveWorkoutSet({
        sessionId,
        exerciseId,
        setNumber,
        weight,
        reps: parsedReps,
        rir: parsedRir,
      });

      setCompleted(true);
      onSetSaved();
    } catch (error) {
      console.error("Failed to save workout set:", error);
      setError("Could not save this set. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 rounded-xl bg-surface-muted p-3">
        <span className="w-12 shrink-0 text-sm font-medium text-muted">
          {setNumber}
        </span>

        <div className="flex min-w-0 flex-1 items-center gap-2">
          <input
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            value={weight}
            onChange={(event) => {
              setWeight(event.target.value);
              setCompleted(false);
            }}
            placeholder="kg"
            aria-label={`Set ${setNumber} weight in kilograms`}
            className="min-w-0 flex-1 rounded-lg border border-border bg-surface px-3 py-2.5 text-sm outline-none focus:border-foreground"
          />

          <span className="text-sm text-muted">kg</span>
          <span className="px-1 text-muted">×</span>

          <input
            type="number"
            min="0"
            step="1"
            inputMode="numeric"
            value={reps}
            onChange={(event) => {
              setReps(event.target.value);
              setCompleted(false);
            }}
            placeholder="reps"
            aria-label={`Set ${setNumber} reps`}
            className="min-w-0 flex-1 rounded-lg border border-border bg-surface px-3 py-2.5 text-sm outline-none focus:border-foreground"
          />

          <span className="text-sm text-muted">reps</span>
        </div>

        <label className="flex items-center gap-2 text-sm text-muted">
          RIR
          <select
            value={rir}
            onChange={(event) => {
              setRir(event.target.value);
              setCompleted(false);
            }}
            aria-label={`Set ${setNumber} reps in reserve`}
            className="rounded-lg border border-border bg-surface px-2 py-2.5 text-sm text-foreground outline-none focus:border-foreground"
          >
            <option value="">—</option>
            {[0, 1, 2, 3, 4, 5].map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          onClick={completeSet}
          disabled={saving}
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border text-sm font-bold transition-colors ${
            completed
              ? "border-foreground bg-foreground text-background"
              : "border-border bg-surface hover:border-foreground"
          }`}
          aria-label={`Save set ${setNumber}`}
        >
          {saving ? "…" : "✓"}
        </button>
      </div>

      {error && (
        <p className="mt-2 text-sm text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
