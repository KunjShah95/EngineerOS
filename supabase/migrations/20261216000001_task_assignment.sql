-- Richer tasks: a type, an assignee, who created it, and private reference files.
--
--   1. tasks.type        — task / bug / feature / improvement / chore.
--   2. tasks.assignee_id — a member of the task's workspace (checked by trigger).
--   3. tasks.created_by  — set from auth.uid() on insert; existing rows stay null.
--   4. task_attachments  — reference images, videos and files for a task, stored
--      in the private "task-attachments" bucket. Unlike the rest of a task they
--      are NOT visible to every member: only workspace owners (admins), the
--      task's assignee, the task's creator and the uploader can see them.

-- ============================================================
-- TASK TYPE, ASSIGNEE, CREATOR
-- ============================================================

create type public.task_type as enum ('task', 'bug', 'feature', 'improvement', 'chore');

alter table public.tasks
  add column if not exists type public.task_type not null default 'task',
  add column if not exists assignee_id uuid references public.users (id) on delete set null,
  add column if not exists created_by uuid references public.users (id) on delete set null
    default auth.uid();

create index if not exists tasks_assignee_idx
  on public.tasks (workspace_id, assignee_id)
  where deleted_at is null and assignee_id is not null;

-- An assignee must belong to the task's workspace. A foreign key can't say that,
-- and without it anyone could assign (and so expose private files to) a stranger.
create or replace function public.check_task_assignee()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if new.assignee_id is null then
    return new;
  end if;
  if exists (
    select 1 from public.workspace_members m
    where m.workspace_id = new.workspace_id and m.user_id = new.assignee_id
  ) or exists (
    select 1 from public.workspaces w
    where w.id = new.workspace_id and w.owner_id = new.assignee_id
  ) then
    return new;
  end if;
  raise exception 'assignee is not a member of this workspace'
    using errcode = '23514';
end;
$$;

create trigger tasks_check_assignee
  before insert or update of assignee_id, workspace_id on public.tasks
  for each row execute procedure public.check_task_assignee();

-- Who can be assigned. `users` is readable only by its own row, so an editor
-- couldn't otherwise see teammates' names. Returns nothing to non-members.
create or replace function public.workspace_member_directory(ws uuid)
returns table (
  user_id uuid,
  display_name text,
  email text,
  avatar_url text,
  role public.workspace_role
)
language sql
stable
security definer set search_path = public
as $$
  select u.id, u.display_name, u.email, u.avatar_url, m.role
  from public.workspace_members m
  join public.users u on u.id = m.user_id
  where m.workspace_id = ws
    and public.is_workspace_member(ws)
  order by m.joined_at;
$$;

revoke all on function public.workspace_member_directory(uuid) from public;
grant execute on function public.workspace_member_directory(uuid) to authenticated;

-- ============================================================
-- TASK ATTACHMENTS
-- ============================================================

create table public.task_attachments (
  id            uuid primary key default gen_random_uuid(),
  task_id       uuid not null references public.tasks (id) on delete cascade,
  workspace_id  uuid not null references public.workspaces (id) on delete cascade,
  uploaded_by   uuid references public.users (id) on delete set null default auth.uid(),
  name          text not null,
  storage_path  text not null unique,
  mime_type     text,
  size_bytes    bigint,
  created_at    timestamptz not null default now()
);

create index task_attachments_task_idx
  on public.task_attachments (task_id, created_at desc);

-- Who may see a task's reference files: workspace owners, the assignee and the
-- creator. Security definer so it can read `tasks` without recursing through
-- policies; it only ever answers for the calling user.
create or replace function public.can_view_task_files(task uuid)
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1 from public.tasks t
    where t.id = task
      and public.is_workspace_member(t.workspace_id)
      and (
        t.assignee_id = auth.uid()
        or t.created_by = auth.uid()
        or public.is_workspace_owner(t.workspace_id)
      )
  );
$$;

alter table public.task_attachments enable row level security;

grant select, insert, delete on public.task_attachments to authenticated;

create policy "admins, assignee and uploader can read task files"
  on public.task_attachments for select using (
    public.can_view_task_files(task_id)
    or (uploaded_by = auth.uid() and public.is_workspace_member(workspace_id))
  );

create policy "members can attach files to their workspace's tasks"
  on public.task_attachments for insert with check (
    uploaded_by = auth.uid()
    and exists (
      select 1 from public.tasks t
      where t.id = task_id
        and t.workspace_id = task_attachments.workspace_id
        and public.is_workspace_member(t.workspace_id)
    )
  );

create policy "admins and uploader can delete task files"
  on public.task_attachments for delete using (
    uploaded_by = auth.uid() or public.is_workspace_owner(workspace_id)
  );

-- ============================================================
-- STORAGE — private bucket, objects at {workspace_id}/{task_id}/{file}
-- ============================================================

insert into storage.buckets (id, name, public)
values ('task-attachments', 'task-attachments', false)
on conflict (id) do nothing;

-- Upload: any member, into their own workspace's folder.
create policy "members can upload task files"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'task-attachments'
    and exists (
      select 1 from public.workspaces w
      where w.id::text = (storage.foldername(storage.objects.name))[1]
        and public.is_workspace_member(w.id)
    )
  );

-- Read: only when the caller can see the matching task_attachments row (the
-- subquery runs under that table's RLS), or they uploaded the object.
create policy "permitted users can read task files"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'task-attachments'
    and (
      owner_id = (select auth.uid()::text)
      or exists (
        select 1 from public.task_attachments a
        where a.storage_path = storage.objects.name
      )
    )
  );

create policy "admins and uploader can delete task files"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'task-attachments'
    and (
      owner_id = (select auth.uid()::text)
      or exists (
        select 1 from public.workspaces w
        where w.id::text = (storage.foldername(storage.objects.name))[1]
          and public.is_workspace_owner(w.id)
      )
    )
  );

notify pgrst, 'reload schema';
