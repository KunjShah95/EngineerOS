import { NextResponse } from "next/server";

import { listTraces } from "@/lib/observability/trace-store";
import { requireWorkspace } from "@/lib/supabase/auth";

export async function GET() {
  const auth = await requireWorkspace();
  if (auth.error) return auth.error;
  const owner = { userId: auth.user.id, workspaceId: auth.workspace.id };

  const traces = listTraces(owner, 50).map((t) => ({
    id: t.id,
    question: t.question,
    startedAt: t.startedAt,
    durationMs: t.durationMs,
    metadata: t.metadata,
  }));
  return NextResponse.json({ traces });
}