"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { deleteProgram } from "@/app/programs/[id]/actions";
import { ActionError } from "@/components/ui/ActionError";

type Props = {
  programId: string;
  programName: string;
};

export function DeleteProgramButton({ programId, programName }: Props) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    const confirmed = window.confirm(
      `Delete "${programName}"? Programs with workout history cannot be deleted.`,
    );

    if (!confirmed) return;

    try {
      setDeleting(true);
      setError(null);
      await deleteProgram(programId);
      router.push("/programs");
      router.refresh();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Could not delete this program. Please try again.",
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={remove}
        disabled={deleting}
        className="rounded-xl border border-danger/30 px-4 py-2.5 text-sm font-semibold text-danger transition-colors hover:bg-danger/5 disabled:opacity-50"
      >
        {deleting ? "Deleting..." : "Delete program"}
      </button>
      <ActionError message={error} />
    </div>
  );
}
