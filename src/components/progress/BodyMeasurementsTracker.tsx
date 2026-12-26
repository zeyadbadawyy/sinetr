"use client";

import { useMemo, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";

import {
  deleteBodyMeasurementEntry,
  saveBodyMeasurements,
} from "@/app/progress/measurements/actions";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import type { SaveBodyMeasurementsInput } from "@/lib/validation";

const fields = [
  { key: "neck", label: "Neck" },
  { key: "shoulders", label: "Shoulders" },
  { key: "chest", label: "Chest" },
  { key: "leftArm", label: "Left arm" },
  { key: "rightArm", label: "Right arm" },
  { key: "waist", label: "Waist" },
  { key: "hips", label: "Hips" },
  { key: "leftThigh", label: "Left thigh" },
  { key: "rightThigh", label: "Right thigh" },
  { key: "leftCalf", label: "Left calf" },
  { key: "rightCalf", label: "Right calf" },
] as const;

type MeasurementKey = (typeof fields)[number]["key"];
type Entry = {
  id: string;
  recordedOn: string;
} & Record<MeasurementKey, number | null>;
type FormValues = Record<MeasurementKey, string>;

function emptyValues(): FormValues {
  return {
    neck: "",
    shoulders: "",
    chest: "",
    leftArm: "",
    rightArm: "",
    waist: "",
    hips: "",
    leftThigh: "",
    rightThigh: "",
    leftCalf: "",
    rightCalf: "",
  };
}

function formatMeasurement(value: number | null) {
  return value === null ? "—" : `${value.toFixed(1)} cm`;
}

function formatDate(value: string) {
  return new Date(`${value}T12:00:00`).toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function BodyMeasurementsTracker({
  entries,
  today,
}: {
  entries: Entry[];
  today: string;
}) {
  const router = useRouter();
  const [recordedOn, setRecordedOn] = useState(today);
  const [values, setValues] = useState<FormValues>(emptyValues);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  const latest = entries.length > 0 ? entries[entries.length - 1] : null;
  const latestValues = useMemo(() => {
    const result = {} as Record<MeasurementKey, number | null>;
    for (const field of fields) {
      const matching = [...entries].reverse().find((entry) => entry[field.key] !== null);
      result[field.key] = matching?.[field.key] ?? null;
    }
    return result;
  }, [entries]);

  function updateField(key: MeasurementKey, value: string) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function editEntry(entry: Entry) {
    setRecordedOn(entry.recordedOn);
    const next = emptyValues();
    for (const field of fields) {
      const value = entry[field.key];
      next[field.key] = value === null ? "" : String(value);
    }
    setValues(next);
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const payload: Partial<Record<MeasurementKey, number>> = {};
    for (const field of fields) {
      const raw = values[field.key].trim();
      if (!raw) continue;
      const parsed = Number(raw);
      if (!Number.isFinite(parsed) || parsed <= 0 || parsed > 300) {
        setError(`${field.label} must be between 0 and 300 cm.`);
        return;
      }
      payload[field.key] = parsed;
    }

    if (Object.keys(payload).length === 0) {
      setError("Enter at least one measurement.");
      return;
    }
    if (!recordedOn) {
      setError("Choose a measurement date.");
      return;
    }

    startTransition(async () => {
      try {
        await saveBodyMeasurements({
          recordedOn,
          ...payload,
        } as SaveBodyMeasurementsInput);
        setValues(emptyValues());
        setRecordedOn(today);
        router.refresh();
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Could not save these measurements.");
      }
    });
  }

  function remove(entry: Entry) {
    if (!window.confirm(`Delete all measurements from ${formatDate(entry.recordedOn)}?`)) {
      return;
    }

    startTransition(async () => {
      try {
        await deleteBodyMeasurementEntry(entry.id);
        router.refresh();
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Could not delete this entry.");
      }
    });
  }

  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="space-y-6">
        <Card className="p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">Latest measurements</h2>
              <p className="mt-1 text-sm text-muted">
                Most recent recorded value for each area.
              </p>
            </div>
            <span className="rounded-lg bg-surface-muted px-3 py-1.5 text-xs font-medium text-muted">
              Centimeters
            </span>
          </div>
          {latest ? (
            <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {fields.map((field) => (
                <div key={field.key} className="rounded-xl bg-surface-muted p-3">
                  <p className="text-xs font-medium text-muted">{field.label}</p>
                  <p className="mt-1 text-lg font-semibold tabular-nums">
                    {formatMeasurement(latestValues[field.key])}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-5 rounded-xl bg-surface-muted p-5 text-sm text-muted">
              Your latest measurements will appear here after your first entry.
            </p>
          )}
          {latest && (
            <p className="mt-4 text-xs text-muted">
              Latest entry: {formatDate(latest.recordedOn)}
            </p>
          )}
        </Card>

        <Card className="p-5 sm:p-6">
          <div>
            <h2 className="text-lg font-semibold">Measurement history</h2>
            <p className="mt-1 text-sm text-muted">
              {entries.length} recorded {entries.length === 1 ? "entry" : "entries"}. Saving the same date updates that entry.
            </p>
          </div>
          {entries.length === 0 ? (
            <p className="mt-5 rounded-xl bg-surface-muted p-5 text-sm text-muted">
              Your measurement history will appear here after your first entry.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {[...entries].reverse().map((entry) => (
                <div key={entry.id} className="rounded-xl border border-border p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="font-medium">{formatDate(entry.recordedOn)}</p>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => editEntry(entry)}
                        disabled={isPending}
                        className="text-xs font-medium text-muted transition-colors hover:text-foreground disabled:opacity-50"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(entry)}
                        disabled={isPending}
                        className="text-xs font-medium text-muted transition-colors hover:text-red-600 disabled:opacity-50"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-3">
                    {fields.filter((field) => entry[field.key] !== null).map((field) => (
                      <p key={field.key} className="text-muted">
                        {field.label}: <span className="font-medium text-foreground">{formatMeasurement(entry[field.key])}</span>
                      </p>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <aside>
        <Card className="p-5 sm:p-6">
          <h2 className="font-semibold">Log measurements</h2>
          <p className="mt-1 text-sm text-muted">
            Enter the measurements you have. All fields are optional; at least one is required. When updating a date, blank fields keep their previous values.
          </p>
          <form onSubmit={submit} className="mt-5 space-y-4">
            <div>
              <label htmlFor="measurement-date" className="mb-2 block text-sm font-medium">
                Date
              </label>
              <input
                id="measurement-date"
                type="date"
                max={today}
                required
                value={recordedOn}
                onChange={(event) => setRecordedOn(event.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-signal"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              {fields.map((field) => (
                <div key={field.key}>
                  <label htmlFor={`measurement-${field.key}`} className="mb-1.5 block text-xs font-medium text-muted">
                    {field.label} (cm)
                  </label>
                  <input
                    id={`measurement-${field.key}`}
                    type="number"
                    min="0.01"
                    max="300"
                    step="0.1"
                    inputMode="decimal"
                    value={values[field.key]}
                    onChange={(event) => updateField(field.key, event.target.value)}
                    placeholder="—"
                    className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-signal"
                  />
                </div>
              ))}
            </div>
            {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
            <Button type="submit" disabled={isPending} className="w-full">
              {isPending ? "Saving..." : "Save measurements"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={isPending}
              className="w-full"
              onClick={() => {
                setValues(emptyValues());
                setRecordedOn(today);
                setError("");
              }}
            >
              Clear form
            </Button>
          </form>
        </Card>
      </aside>
    </div>
  );
}
