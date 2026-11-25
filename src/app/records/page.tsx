
import Link from "next/link";

import { AppShell } from "@/components/layout/AppShell";
import { Card } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";

import { requireUser } from "@/lib/auth/require-user";
import { getPersonalRecords } from "@/lib/db/queries/personal-records";

function formatDate(date: Date) {
  return new Date(date).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default async function PersonalRecordsPage() {
  const user = await requireUser();
  const records = await getPersonalRecords(user.id);

  return (
    <AppShell>
      <Container className="py-10">
        <Link
          href="/training"
          className="text-sm font-medium text-muted transition-colors hover:text-foreground"
        >
          ← Training
        </Link>

        <header className="mt-6">
          <p className="text-sm font-medium text-muted">
            Your fitness journey
          </p>

          <h1 className="mt-2 text-4xl font-semibold tracking-tight">
            Personal Records
          </h1>

          <p className="mt-3 max-w-2xl text-muted">
            Every milestone counts. Explore your best performances
            across all your exercises.
          </p>
        </header>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <Card className="p-5">
            <p className="text-sm text-muted">
              Exercises tracked
            </p>
            <p className="mt-2 text-3xl font-semibold">
              {records.length}
            </p>
          </Card>

          <Card className="p-5">
            <p className="text-sm text-muted">
              Record categories
            </p>
            <p className="mt-2 text-3xl font-semibold">
              3
            </p>
          </Card>
        </div>

        <section className="mt-10">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-xl font-semibold">
              Your best performances
            </h2>

            <span className="text-sm text-muted">
              {records.length} exercises
            </span>
          </div>

          {records.length === 0 ? (
            <Card className="mt-4 p-8">
              <h3 className="font-semibold">
                Your first record is waiting.
              </h3>

              <p className="mt-2 text-sm text-muted">
                Complete workouts and record your sets.
                Your personal records will appear here
                automatically.
              </p>

              <Link
                href="/training"
                className="mt-5 inline-block text-sm font-semibold hover:underline"
              >
                Explore training →
              </Link>
            </Card>
          ) : (
            <div className="mt-4 space-y-4">
              {records.map((record) => (
                <Card
                  key={record.exerciseId}
                  className="p-5 sm:p-6"
                >
                  <h3 className="text-lg font-semibold">
                    {record.exerciseName}
                  </h3>

                  <div className="mt-5 grid gap-4 sm:grid-cols-3">
                    <div className="rounded-xl bg-surface-muted p-4">
                      <p className="text-sm text-muted">
                        Heaviest weight
                      </p>

                      {record.heaviestWeight ? (
                        <>
                          <p className="mt-2 text-2xl font-semibold">
                            {record.heaviestWeight.weight.toLocaleString()} kg
                          </p>

                          <p className="mt-2 text-xs text-muted">
                            {formatDate(
                              record.heaviestWeight.achievedAt,
                            )}
                          </p>
                        </>
                      ) : (
                        <p className="mt-2 text-sm text-muted">
                          No record yet
                        </p>
                      )}
                    </div>

                    <div className="rounded-xl bg-surface-muted p-4">
                      <p className="text-sm text-muted">
                        Highest session volume
                      </p>

                      {record.highestVolume ? (
                        <>
                          <p className="mt-2 text-2xl font-semibold">
                            {Math.round(
                              record.highestVolume.volume,
                            ).toLocaleString()} kg
                          </p>

                          <p className="mt-2 text-xs text-muted">
                            {formatDate(
                              record.highestVolume.achievedAt,
                            )}
                          </p>
                        </>
                      ) : (
                        <p className="mt-2 text-sm text-muted">
                          No record yet
                        </p>
                      )}
                    </div>

                    <div className="rounded-xl bg-surface-muted p-4">
                      <p className="text-sm text-muted">
                        Most reps in one set
                      </p>

                      {record.highestReps ? (
                        <>
                          <p className="mt-2 text-2xl font-semibold">
                            {record.highestReps.reps} reps
                          </p>

                          <p className="mt-1 text-sm text-muted">
                            At {record.highestReps.weight} kg
                          </p>

                          <p className="mt-2 text-xs text-muted">
                            {formatDate(
                              record.highestReps.achievedAt,
                            )}
                          </p>
                        </>
                      ) : (
                        <p className="mt-2 text-sm text-muted">
                          No record yet
                        </p>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </section>
      </Container>
    </AppShell>
  );
}
