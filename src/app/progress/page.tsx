import Link from "next/link";

import { AppShell } from "@/components/layout/AppShell";
import { BodyweightTracker } from "@/components/progress/BodyweightTracker";
import { Container } from "@/components/ui/Container";
import { requireUser } from "@/lib/auth/require-user";
import { getBodyweightEntries } from "@/lib/db/queries/bodyweight";

export default async function ProgressPage() {
  const user = await requireUser();
  const entries = await getBodyweightEntries(user.id);

  return (
    <AppShell>
      <Container className="py-10">
        <header>
          <p className="text-sm font-medium text-muted">Progress engine</p>
          <h1 className="mt-2 text-4xl font-semibold tracking-tight">
            Bodyweight
          </h1>
          <p className="mt-3 max-w-2xl text-muted">
            Record your weigh-ins and follow the trend over time.
            Your entries are private to your account.
          </p>
        </header>

        <div className="mt-6">
          <Link
            href="/progress/measurements"
            className="inline-flex items-center rounded-xl border border-border bg-surface px-4 py-3 text-sm font-semibold transition-colors hover:bg-surface-muted"
          >
            Track body measurements <span className="ml-2" aria-hidden="true">→</span>
          </Link>
        </div>

        <BodyweightTracker
          entries={entries.map((entry) => ({
            ...entry,
            weight: Number(entry.weight),
          }))}
          today={new Date().toISOString().slice(0, 10)}
        />
      </Container>
    </AppShell>
  );
}
