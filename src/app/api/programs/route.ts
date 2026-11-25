import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { db } from "@/lib/db";
import { programs } from "@/lib/db/schema";

export async function POST(request: Request) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Unauthorized." },
      { status: 401 },
    );
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 },
    );
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 },
    );
  }

  const data = body as {
    name?: unknown;
    description?: unknown;
  };

  const name =
    typeof data.name === "string" ? data.name.trim() : "";

  const description =
    typeof data.description === "string"
      ? data.description.trim()
      : "";

  if (!name) {
    return NextResponse.json(
      { error: "Program name is required." },
      { status: 400 },
    );
  }

  if (name.length > 100) {
    return NextResponse.json(
      { error: "Program name is too long." },
      { status: 400 },
    );
  }

  if (description.length > 1000) {
    return NextResponse.json(
      { error: "Description is too long." },
      { status: 400 },
    );
  }

  try {
    const [program] = await db
      .insert(programs)
      .values({
        creatorId: user.id,
        name,
        description: description || null,
      })
      .returning({
        id: programs.id,
      });

    return NextResponse.json(program, { status: 201 });
  } catch (error) {
    console.error("Failed to create program:", error);

    return NextResponse.json(
      { error: "Failed to create program." },
      { status: 500 },
    );
  }
}