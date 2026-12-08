"use client";

import { useState } from "react";

import { createWorkoutDay } from "@/app/programs/[id]/actions";
import { ActionError } from "@/components/ui/ActionError";

type Props = {
  programId: string;
};

export function AddWorkoutDayForm({ programId }: Props) {
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (!name.trim()) {
      return;
    }

    try {
      setLoading(true);
      setError(null);

      await createWorkoutDay(programId, name.trim());
      setName("");
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Could not add this workout day. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-2xl border border-border bg-surface p-6">
      <h3 className="text-lg font-semibold">Add workout day</h3>

      <div className="mt-4 flex gap-3">
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Push Day"
          maxLength={100}
          className="flex-1 rounded-xl border border-border bg-background px-4 py-3"
        />

        <button
          type="button"
          onClick={submit}
          disabled={loading || !name.trim()}
          className="rounded-xl bg-foreground px-4 py-3 text-background disabled:opacity-50"
        >
          {loading ? "Adding..." : "Add"}
        </button>
      </div>

      <ActionError message={error} />
    </div>
  );
}
