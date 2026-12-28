import { useQuery } from "@tanstack/react-query";

import { createClient } from "@/lib/supabase/client";
import { useProfile } from "@/hooks/useProfile";

export interface Assignee {
  id: string;
  name: string;
  email: string | null;
  avatarUrl: string | null;
  isMe: boolean;
}

interface DirectoryRow {
  user_id: string;
  display_name: string | null;
  email: string | null;
  avatar_url: string | null;
}

function nameOf(displayName: string | null | undefined, email: string | null | undefined) {
  return displayName?.trim() || email?.split("@")[0] || "Member";
}

/**
 * People a task can be assigned to: every member of the workspace, with the
 * current user first. Falls back to just the current user when the member
 * directory isn't installed (pre-migration deployments) or the call fails.
 */
export function useAssignees(workspaceId: string | null) {
  const { data: profile } = useProfile();

  // The signed-in user, straight from the session. The `users` profile row can
  // be missing or slow, and "Me" must never depend on it.
  const session = useQuery({
    queryKey: ["auth_user"],
    queryFn: async () => {
      const { data } = await createClient().auth.getUser();
      return data.user ? { id: data.user.id, email: data.user.email ?? null } : null;
    },
    staleTime: 5 * 60_000,
    retry: false,
  });

  const directory = useQuery({
    queryKey: ["member_directory", workspaceId ?? ""],
    queryFn: async (): Promise<DirectoryRow[]> => {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("workspace_member_directory", {
        ws: workspaceId,
      });
      if (error) return [];
      return (data ?? []) as DirectoryRow[];
    },
    enabled: Boolean(workspaceId),
    staleTime: 5 * 60_000,
    retry: false,
  });

  const meId = profile?.id ?? session.data?.id ?? null;
  const meRow = (directory.data ?? []).find((r) => r.user_id === meId);
  const me = meId
    ? {
        id: meId,
        display_name: profile?.display_name ?? meRow?.display_name ?? null,
        email: profile?.email ?? meRow?.email ?? session.data?.email ?? null,
        avatar_url: profile?.avatar_url ?? meRow?.avatar_url ?? null,
      }
    : null;

  const people: Assignee[] = [];
  if (me) {
    people.push({
      id: me.id,
      name: nameOf(me.display_name, me.email),
      email: me.email,
      avatarUrl: me.avatar_url,
      isMe: true,
    });
  }
  for (const row of directory.data ?? []) {
    if (row.user_id === me?.id) continue;
    people.push({
      id: row.user_id,
      name: nameOf(row.display_name, row.email),
      email: row.email,
      avatarUrl: row.avatar_url,
      isMe: false,
    });
  }

  return { people, meId, isLoading: directory.isLoading || session.isLoading };
}

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
