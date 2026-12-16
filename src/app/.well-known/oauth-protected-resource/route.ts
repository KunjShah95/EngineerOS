import type { NextRequest } from "next/server";

import { protectedResourceResponse } from "@/lib/mcp/well-known";

export const dynamic = "force-dynamic";

export function GET(req: NextRequest) {
  return protectedResourceResponse(req);
}
