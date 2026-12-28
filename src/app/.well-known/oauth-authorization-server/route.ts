import { authorizationServerResponse } from "@/lib/mcp/well-known";

export const dynamic = "force-dynamic";

export function GET() {
  return authorizationServerResponse();
}
