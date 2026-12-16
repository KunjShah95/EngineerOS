"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { toast } from "sonner";
import { Loader2, Plug } from "lucide-react";

import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

type Grant = { client: { id: string; name: string; uri: string }; scopes: string[]; granted_at: string };

/**
 * Apps the user has allowed through the connector's OAuth consent screen
 * (Claude, Claude Code, others). Revoking stops new tokens at once; a token
 * already issued stops working when it expires.
 */
export function ConnectedApps() {
  const qc = useQueryClient();
  const grants = useQuery({
    queryKey: ["oauth-grants"],
    queryFn: async () => {
      const { data, error } = await createClient().auth.oauth.listGrants();
      // Not enabled on this Supabase project: show the empty state, not an error.
      if (error) return [] as Grant[];
      return (data ?? []) as Grant[];
    },
  });

  const revoke = useMutation({
    mutationFn: async (clientId: string) => {
      const { error } = await createClient().auth.oauth.revokeGrant({ clientId });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Disconnected");
      qc.invalidateQueries({ queryKey: ["oauth-grants"] });
    },
    onError: () => toast.error("Couldn't disconnect. Try again."),
  });

  return (
    <div className="mt-6 border-t border-border-subtle pt-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-sm font-medium">Connected apps</h3>
          <p className="mt-1 text-xs leading-relaxed text-secondary">
            Claude and other MCP clients you&rsquo;ve allowed to use your workspace.{" "}
            <Link href="/connect#claude" className="text-accent underline-offset-4 hover:underline">
              Connect Claude
            </Link>
          </p>
        </div>
      </div>

      {grants.isLoading ? (
        <div className="mt-4 flex items-center gap-2 text-xs text-secondary">
          <Loader2 className="size-3.5 animate-spin" strokeWidth={1.5} /> Loading…
        </div>
      ) : grants.data && grants.data.length > 0 ? (
        <ul className="mt-4 divide-y divide-border-subtle overflow-hidden rounded-lg bg-surface shadow-card">
          {grants.data.map((g) => (
            <li key={g.client.id} className="flex items-center gap-3 px-3.5 py-3">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-elevated text-secondary shadow-card">
                <Plug className="size-4" strokeWidth={1.5} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{g.client.name}</p>
                <p className="text-xs text-faint">
                  Allowed {new Date(g.granted_at).toLocaleDateString(undefined, { dateStyle: "medium" })}
                </p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                disabled={revoke.isPending}
                onClick={() => revoke.mutate(g.client.id)}
              >
                Disconnect
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 rounded-lg bg-surface px-3.5 py-3 text-xs text-secondary shadow-card">No apps connected yet.</p>
      )}
    </div>
  );
}
