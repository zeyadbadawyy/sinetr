"use client";

import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { useMemo, useState, useTransition } from "react";

import {
  deleteBodyweightEntry,
  saveBodyweight,
} from "@/app/progress/actions";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

type Entry = {
  id: string;
  weight: number;
  recordedOn: string;
};

function formatWeight(value: number) {
  return value.toLocaleString(undefined, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 2,
  });
}

function WeightChart({ entries }: { entries: Entry[] }) {
  const points = useMemo(() => {
    if (entries.length === 0) return [];

    const width = 720;
    const height = 240;
    const pad = { top: 20, right: 24, bottom: 42, left: 52 };
    const values = entries.map((entry) => entry.weight);
    const min = Math.max(0, Math.min(...values) - 1);
    const max = Math.max(...values) + 1;
    const range = max - min || 1;

    return entries.map((entry, index) => ({
      ...entry,
      x: entries.length === 1
        ? width / 2
        : pad.left + (index / (entries.length - 1)) * (width - pad.left - pad.right),
      y: pad.top + ((max - entry.weight) / range) * (height - pad.top - pad.bottom),
      label: new Date(`${entry.recordedOn}T12:00:00`).toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
      }),
    }));
  }, [entries]);

  if (points.length < 2) {
    return (
      <div className="flex min-h-44 items-center justify-center rounded-xl bg-surface-muted px-6 text-center text-sm text-muted">
        Log at least two weigh-ins to see your trend chart.
      </div>
    );
  }

  const line = points.map((point) => `${point.x},${point.y}`).join(" ");

  return (
    <div className="w-full overflow-hidden">
      <svg viewBox="0 0 720 240" className="h-auto w-full" role="img" aria-label="Bodyweight trend over time">
        {[0, 1, 2, 3].map((tick) => {
          const y = 20 + (tick / 3) * 178;
          return (
            <line
              key={tick}
              x1="52"
              x2="696"
              y1={y}
              y2={y}
              stroke="currentColor"
              strokeOpacity="0.12"
              strokeDasharray="4 5"
            />
          );
        })}
        <polyline
          points={line}
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-blue-500"
        />
        {points.map((point) => (
          <circle
            key={point.id}
            cx={point.x}
            cy={point.y}
            r="5"
            fill="currentColor"
            className="text-blue-500"
          >
            <title>{formatWeight(point.weight)} kg · {point.label}</title>
          </circle>
        ))}
        {points.filter((_, index) =>
          index === 0 || index === points.length - 1 ||
          index === Math.floor((points.length - 1) / 2)
        ).map((point) => (
          <text
            key={`${point.id}-label`}
            x={point.x}
            y="226"
            textAnchor="middle"
            fill="currentColor"
            fillOpacity="0.65"
            fontSize="12"
          >
            {point.label}
          </text>
        ))}
      </svg>
    </div>
  );
}

export function BodyweightTracker({
  entries,
  today,
}: {
  entries: Entry[];
  today: string;
}) {
  const router = useRouter();
  const [weight, setWeight] = useState("");
  const [recordedOn, setRecordedOn] = useState(today);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  const latest = entries.length > 0 ? entries[entries.length - 1] : null;
  const previous = entries.length > 1 ? entries[entries.length - 2] : null;
  const change = latest && previous ? latest.weight - previous.weight : null;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const parsedWeight = Number(weight);
    if (!Number.isFinite(parsedWeight) || parsedWeight <= 0 || parsedWeight > 500) {
      setError("Enter a valid bodyweight in kilograms.");
      return;
    }
    if (!recordedOn) {
      setError("Choose a weigh-in date.");
      return;
    }

    startTransition(async () => {
      try {
        await saveBodyweight({ weight: parsedWeight, recordedOn });
        setWeight("");
        router.refresh();
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Could not save this weigh-in.");
      }
    });
  }

  function remove(entry: Entry) {
    if (!window.confirm(`Delete the ${formatWeight(entry.weight)} kg entry from ${entry.recordedOn}?`)) {
      return;
    }

    startTransition(async () => {
      try {
        await deleteBodyweightEntry(entry.id);
        router.refresh();
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Could not delete this weigh-in.");
      }
    });
  }

  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="space-y-6">
        <Card className="p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">Weight trend</h2>
              <p className="mt-1 text-sm text-muted">Your recorded bodyweight over time.</p>
            </div>
            <span className="rounded-lg bg-surface-muted px-3 py-1.5 text-xs font-medium text-muted">
              Kilograms
            </span>
          </div>
          <div className="mt-5">
            <WeightChart entries={entries} />
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">Weigh-in history</h2>
              <p className="mt-1 text-sm text-muted">{entries.length} recorded entries</p>
            </div>
          </div>
          {entries.length === 0 ? (
            <p className="mt-5 rounded-xl bg-surface-muted p-5 text-sm text-muted">
              Your history will appear here after your first weigh-in.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-border">
              {[...entries].reverse().map((entry) => (
                <div key={entry.id} className="flex items-center justify-between gap-4 py-3">
                  <div>
                    <p className="font-medium tabular-nums">{formatWeight(entry.weight)} kg</p>
                    <p className="mt-1 text-xs text-muted">
                      {new Date(`${entry.recordedOn}T12:00:00`).toLocaleDateString(undefined, {
                        weekday: "short",
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => remove(entry)}
                    disabled={isPending}
                    className="text-xs font-medium text-muted transition-colors hover:text-red-600 disabled:opacity-50"
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <aside className="space-y-4">
        <Card className="p-5">
          <p className="text-sm font-medium text-muted">Latest weigh-in</p>
          <p className="mt-2 text-3xl font-semibold tabular-nums">
            {latest ? `${formatWeight(latest.weight)} kg` : "—"}
          </p>
          {latest && (
            <p className="mt-1 text-xs text-muted">
              {new Date(`${latest.recordedOn}T12:00:00`).toLocaleDateString()}
            </p>
          )}
        </Card>

        <Card className="p-5">
          <p className="text-sm font-medium text-muted">Change from previous entry</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums">
            {change === null
              ? "—"
              : `${change > 0 ? "+" : ""}${formatWeight(change)} kg`}
          </p>
          <p className="mt-1 text-xs text-muted">A simple comparison, not a judgement.</p>
        </Card>

        <Card className="p-5">
          <h2 className="font-semibold">Log bodyweight</h2>
          <p className="mt-1 text-sm text-muted">
            One entry per day. Saving the same date again updates that entry.
          </p>
          <form onSubmit={submit} className="mt-5 space-y-4">
            <div>
              <label htmlFor="bodyweight" className="mb-2 block text-sm font-medium">Weight (kg)</label>
              <input
                id="bodyweight"
                type="number"
                min="0.01"
                max="500"
                step="0.01"
                inputMode="decimal"
                required
                value={weight}
                onChange={(event) => setWeight(event.target.value)}
                placeholder="e.g. 83.5"
                className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-signal"
              />
            </div>
            <div>
              <label htmlFor="recordedOn" className="mb-2 block text-sm font-medium">Date</label>
              <input
                id="recordedOn"
                type="date"
                max={today}
                required
                value={recordedOn}
                onChange={(event) => setRecordedOn(event.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-signal"
              />
            </div>
            {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
            <Button type="submit" disabled={isPending} className="w-full">
              {isPending ? "Saving..." : "Save weigh-in"}
            </Button>
          </form>
        </Card>
      </aside>
    </div>
  );
}
