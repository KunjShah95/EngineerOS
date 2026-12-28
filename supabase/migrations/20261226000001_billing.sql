-- EngineerOS — paid plans through Stripe.
--
-- 1. Plans can no longer be granted from the browser. Until now the owner's
--    "update own workspace" policy covered every column, so one client call
--    could set `plan = 'team'`. A trigger now refuses plan and trial changes
--    from signed-in users; only the service role (the Stripe webhook) and
--    migrations may change them. A new workspace created by a user gets the
--    plan the account already pays for, never one it asks for.
-- 2. billing_customers: one row per paying account, written only by the
--    server. A subscription belongs to a person, and its plan applies to every
--    workspace they own (Pro includes 5 workspaces, so it can't be per-row).
-- 3. billing_events: webhook ids already processed, so Stripe's retries are
--    harmless.

-- ============================================================
-- BILLING CUSTOMERS
-- ============================================================

create table public.billing_customers (
  user_id uuid primary key references public.users (id) on delete cascade,
  stripe_customer_id text not null unique,
  stripe_subscription_id text unique,
  plan public.workspace_plan not null default 'free',
  -- Stripe's subscription status: active, trialing, past_due, canceled, ...
  status text,
  billing_interval text check (billing_interval in ('month', 'year')),
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.billing_customers enable row level security;

-- Read your own billing state. No insert/update/delete policy: only the
-- service role writes here.
create policy "read own billing"
  on public.billing_customers for select using (user_id = auth.uid());

grant select on public.billing_customers to authenticated;
grant all on public.billing_customers to service_role;

create table public.billing_events (
  id text primary key,
  type text not null,
  received_at timestamptz not null default now()
);

alter table public.billing_events enable row level security;
-- No policies: invisible to clients.
grant all on public.billing_events to service_role;

-- ============================================================
-- PLAN IS SERVER-OWNED
-- ============================================================

-- The plan an account is entitled to right now: what it pays for, or the best
-- plan an operator assigned by hand to one of its workspaces.
create or replace function public.account_plan(p_user uuid)
returns public.workspace_plan
language sql
stable
security definer set search_path = public
as $$
  -- Only your own plan: callable by signed-in users (the trigger below runs as
  -- them), so it must not answer for anyone else.
  select case when auth.uid() is not null and p_user is distinct from auth.uid()
    then 'free'::public.workspace_plan
  else greatest(
    coalesce(
      (select b.plan from public.billing_customers b
        where b.user_id = p_user and b.status in ('active', 'trialing', 'past_due')),
      'free'::public.workspace_plan
    ),
    coalesce(
      (select max(w.plan) from public.workspaces w
        where w.owner_id = p_user and w.deleted_at is null),
      'free'::public.workspace_plan
    )
  ) end;
$$;

revoke all on function public.account_plan(uuid) from public;
grant execute on function public.account_plan(uuid) to authenticated, service_role;

create or replace function public.guard_workspace_plan()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  -- Service role (webhooks, cron) and migrations are trusted. Everyone else is
  -- a browser.
  if current_user not in ('authenticated', 'anon') then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.plan := public.account_plan(new.owner_id);
    new.trial_ends_at := null;
    return new;
  end if;

  if new.plan is distinct from old.plan or new.trial_ends_at is distinct from old.trial_ends_at then
    raise exception 'plan changes go through billing' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists workspaces_guard_plan on public.workspaces;
create trigger workspaces_guard_plan
  before insert or update on public.workspaces
  for each row execute procedure public.guard_workspace_plan();

notify pgrst, 'reload schema';
