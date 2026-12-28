-- EngineerOS is free for everyone: remove plans and plan limits.
--
-- Drops the plan guard, the plan helper functions, the workspaces.plan and
-- trial_ends_at columns and the workspace_plan type. Membership, invites and
-- roles from the tenancy migration are untouched.

drop trigger if exists workspaces_guard_plan on public.workspaces;
drop function if exists public.guard_workspace_plan();
drop function if exists public.account_plan(uuid);
drop function if exists public.ai_usage_this_month(uuid);
drop function if exists public.count_owned_workspaces();

alter table public.workspaces
  drop column if exists plan,
  drop column if exists trial_ends_at;

drop type if exists public.workspace_plan;

notify pgrst, 'reload schema';
