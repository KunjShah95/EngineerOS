import { NextResponse, type NextRequest } from "next/server";

import { getTrace } from "@/lib/observability/trace-store";
import { requireWorkspace } from "@/lib/supabase/auth";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireWorkspace();
  if (auth.error) return auth.error;
  const owner = { userId: auth.user.id, workspaceId: auth.workspace.id };

  const { id } = await params;
  const trace = getTrace(id, owner);
  if (!trace) return NextResponse.json({ error: "not-found" }, { status: 404 });
  return NextResponse.json({ trace });
}