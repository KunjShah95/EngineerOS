-- EngineerOS is free: Stripe billing is removed.
--
-- Drops the tables the Stripe webhook wrote to. The plan guard from
-- 20261226000001 stays: signed-in users still can't change a workspace's
-- plan, and a new workspace still gets its owner's plan. Plans can only be
-- set with the service role (by hand).

-- Same function, without the billing_customers lookup.
create or replace function public.account_plan(p_user uuid)
returns public.workspace_plan
language sql
stable
security definer set search_path = public
as $$
  select case when auth.uid() is not null and p_user is distinct from auth.uid()
    then 'free'::public.workspace_plan
  else coalesce(
    (select max(w.plan) from public.workspaces w
      where w.owner_id = p_user and w.deleted_at is null),
    'free'::public.workspace_plan
  ) end;
$$;

revoke all on function public.account_plan(uuid) from public;
grant execute on function public.account_plan(uuid) to authenticated, service_role;

drop table if exists public.billing_events;
drop table if exists public.billing_customers;

notify pgrst, 'reload schema';
