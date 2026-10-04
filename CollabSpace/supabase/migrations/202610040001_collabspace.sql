-- CollabSpace core schema, RLS, concurrency guard, Storage, and Realtime.

create extension if not exists pgcrypto;

create schema if not exists private;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text not null default 'New teammate',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 120),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  owner_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.workspace_members (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'admin', 'member', 'viewer')),
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 160),
  description text,
  key text not null check (key ~ '^[A-Z0-9]{2,8}$'),
  color text default '#111111',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists projects_workspace_key_idx on public.projects(workspace_id, key);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 180),
  description text not null default '',
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'review', 'done')),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'urgent')),
  assignee_id uuid references auth.users(id) on delete set null,
  deadline timestamptz,
  position integer not null default 0,
  version integer not null default 1 check (version >= 1),
  created_by uuid not null references auth.users(id) on delete restrict default auth.uid(),
  updated_by uuid not null references auth.users(id) on delete restrict default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists tasks_project_status_position_idx on public.tasks(project_id, status, position);
create index if not exists tasks_project_updated_idx on public.tasks(project_id, updated_at desc);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 3000),
  created_by uuid not null references auth.users(id) on delete restrict default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists comments_task_created_idx on public.comments(task_id, created_at);

create table if not exists public.attachments (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  storage_path text not null unique,
  file_name text not null check (char_length(trim(file_name)) between 1 and 255),
  file_size bigint not null check (file_size >= 0),
  mime_type text,
  uploaded_by uuid not null references auth.users(id) on delete restrict default auth.uid(),
  created_at timestamptz not null default now()
);

create index if not exists attachments_task_idx on public.attachments(task_id, created_at desc);

create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  task_id uuid references public.tasks(id) on delete set null,
  actor_id uuid not null references auth.users(id) on delete restrict default auth.uid(),
  action text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists activity_project_created_idx on public.activity_logs(project_id, created_at desc);
create index if not exists activity_workspace_created_idx on public.activity_logs(workspace_id, created_at desc);

-- Security helpers live outside the exposed public schema. They intentionally use SECURITY DEFINER
-- because RLS policies for workspace membership otherwise recurse on workspace_members itself.
create or replace function private.workspace_role(target_workspace uuid)
returns text
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select wm.role
  from public.workspace_members wm
  where wm.workspace_id = target_workspace
    and wm.user_id = (select auth.uid())
  limit 1
$$;

create or replace function private.is_workspace_member(target_workspace uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select private.workspace_role(target_workspace) is not null
$$;

create or replace function private.can_write_workspace(target_workspace uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select private.workspace_role(target_workspace) in ('owner', 'admin', 'member')
$$;


create or replace function private.is_workspace_owner(target_workspace uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (select 1 from public.workspaces w where w.id = target_workspace and w.owner_id = (select auth.uid()))
$$;

create or replace function private.can_view_profile(target_user uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select target_user = (select auth.uid())
    or exists (
      select 1
      from public.workspace_members viewer_mem
      join public.workspace_members target_mem
        on target_mem.workspace_id = viewer_mem.workspace_id
      where viewer_mem.user_id = (select auth.uid())
        and target_mem.user_id = target_user
    )
$$;

revoke all on schema private from public;
grant usage on schema private to authenticated;
grant execute on function private.workspace_role(uuid) to authenticated;
grant execute on function private.is_workspace_member(uuid) to authenticated;
grant execute on function private.can_write_workspace(uuid) to authenticated;
grant execute on function private.can_view_profile(uuid) to authenticated;
grant execute on function private.is_workspace_owner(uuid) to authenticated;

-- New auth users get a profile automatically.
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), split_part(coalesce(new.email, 'user'), '@', 1))
  )
  on conflict (id) do update
    set email = excluded.email;
  return new;
end;
$$;

revoke all on function private.handle_new_user() from public;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function private.handle_new_user();

-- Generic updated_at touch.
create or replace function private.touch_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function private.enforce_task_version()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
declare
  expected text;
begin
  expected := current_setting('collabspace.expected_version', true);
  if expected is null or expected = '' then
    raise exception using errcode = 'P0001', message = 'TASK_VERSION_REQUIRED';
  end if;
  if expected::integer <> old.version then
    raise exception using errcode = 'P0001', message = 'TASK_VERSION_MISMATCH';
  end if;
  if new.version <> old.version + 1 then
    raise exception using errcode = 'P0001', message = 'TASK_VERSION_INCREMENT_INVALID';
  end if;
  if new.updated_by <> (select auth.uid()) then
    raise exception using errcode = 'P0001', message = 'TASK_UPDATED_BY_INVALID';
  end if;
  if new.project_id <> old.project_id or new.created_by <> old.created_by then
    raise exception using errcode = 'P0001', message = 'TASK_IMMUTABLE_FIELD';
  end if;
  return new;
end;
$$;

create or replace function private.log_task_activity()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
declare
  project_workspace uuid;
  changed jsonb := '{}'::jsonb;
begin
  select workspace_id into project_workspace from public.projects where id = coalesce(new.project_id, old.project_id);
  if tg_op = 'INSERT' then
    insert into public.activity_logs(workspace_id, project_id, task_id, actor_id, action, metadata)
    values (project_workspace, new.project_id, new.id, (select auth.uid()), 'task.created', jsonb_build_object('title', new.title, 'version', new.version));
    return new;
  elsif tg_op = 'UPDATE' then
    if old.title is distinct from new.title then changed := changed || jsonb_build_object('title', jsonb_build_object('from', old.title, 'to', new.title)); end if;
    if old.description is distinct from new.description then changed := changed || jsonb_build_object('description', jsonb_build_object('from', old.description, 'to', new.description)); end if;
    if old.status is distinct from new.status then changed := changed || jsonb_build_object('status', jsonb_build_object('from', old.status, 'to', new.status)); end if;
    if old.priority is distinct from new.priority then changed := changed || jsonb_build_object('priority', jsonb_build_object('from', old.priority, 'to', new.priority)); end if;
    if old.assignee_id is distinct from new.assignee_id then changed := changed || jsonb_build_object('assignee_id', jsonb_build_object('from', old.assignee_id, 'to', new.assignee_id)); end if;
    if old.deadline is distinct from new.deadline then changed := changed || jsonb_build_object('deadline', jsonb_build_object('from', old.deadline, 'to', new.deadline)); end if;
    insert into public.activity_logs(workspace_id, project_id, task_id, actor_id, action, metadata)
    values (project_workspace, new.project_id, new.id, (select auth.uid()), 'task.updated', jsonb_build_object('version', new.version, 'changes', changed));
    if old.status is distinct from new.status and new.status = 'done' then
      insert into public.activity_logs(workspace_id, project_id, task_id, actor_id, action, metadata)
      values (project_workspace, new.project_id, new.id, (select auth.uid()), 'task.completed', '{}'::jsonb);
    end if;
    return new;
  else
    insert into public.activity_logs(workspace_id, project_id, task_id, actor_id, action, metadata)
    values (project_workspace, old.project_id, old.id, (select auth.uid()), 'task.deleted', jsonb_build_object('title', old.title));
    return old;
  end if;
end;
$$;

create or replace function private.log_project_activity()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.activity_logs(workspace_id, project_id, actor_id, action, metadata)
    values (new.workspace_id, new.id, (select auth.uid()), 'project.created', jsonb_build_object('name', new.name, 'key', new.key));
    return new;
  elsif tg_op = 'UPDATE' then
    insert into public.activity_logs(workspace_id, project_id, actor_id, action, metadata)
    values (new.workspace_id, new.id, (select auth.uid()), 'project.updated', jsonb_build_object('name', new.name, 'key', new.key));
    return new;
  else
    insert into public.activity_logs(workspace_id, actor_id, action, metadata)
    values (old.workspace_id, (select auth.uid()), 'project.deleted', jsonb_build_object('name', old.name, 'key', old.key));
    return old;
  end if;
end;
$$;

create or replace function private.log_comment_activity()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
declare
  p_id uuid;
  w_id uuid;
begin
  select project_id into p_id from public.tasks where id = coalesce(new.task_id, old.task_id);
  select workspace_id into w_id from public.projects where id = p_id;
  if tg_op = 'INSERT' then
    insert into public.activity_logs(workspace_id, project_id, task_id, actor_id, action, metadata)
    values (w_id, p_id, new.task_id, (select auth.uid()), 'comment.created', jsonb_build_object('comment_id', new.id));
    return new;
  elsif tg_op = 'UPDATE' then
    insert into public.activity_logs(workspace_id, project_id, task_id, actor_id, action, metadata)
    values (w_id, p_id, new.task_id, (select auth.uid()), 'comment.updated', jsonb_build_object('comment_id', new.id));
    return new;
  else
    insert into public.activity_logs(workspace_id, project_id, task_id, actor_id, action, metadata)
    values (w_id, p_id, old.task_id, (select auth.uid()), 'comment.deleted', jsonb_build_object('comment_id', old.id));
    return old;
  end if;
end;
$$;

create or replace function private.log_attachment_activity()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
declare
  w_id uuid;
begin
  select workspace_id into w_id from public.projects where id = coalesce(new.project_id, old.project_id);
  if tg_op = 'INSERT' then
    insert into public.activity_logs(workspace_id, project_id, task_id, actor_id, action, metadata)
    values (w_id, new.project_id, new.task_id, (select auth.uid()), 'attachment.created', jsonb_build_object('file_name', new.file_name, 'file_size', new.file_size));
    return new;
  else
    insert into public.activity_logs(workspace_id, project_id, task_id, actor_id, action, metadata)
    values (w_id, old.project_id, old.task_id, (select auth.uid()), 'attachment.deleted', jsonb_build_object('file_name', old.file_name));
    return old;
  end if;
end;
$$;

create trigger profiles_touch_updated_at before update on public.profiles for each row execute function private.touch_updated_at();
create trigger workspaces_touch_updated_at before update on public.workspaces for each row execute function private.touch_updated_at();
create trigger projects_touch_updated_at before update on public.projects for each row execute function private.touch_updated_at();
create trigger comments_touch_updated_at before update on public.comments for each row execute function private.touch_updated_at();
create trigger tasks_touch_updated_at before update on public.tasks for each row execute function private.touch_updated_at();
create trigger tasks_version_guard before update on public.tasks for each row execute function private.enforce_task_version();

drop trigger if exists task_activity_trigger on public.tasks;
create trigger task_activity_trigger after insert or update or delete on public.tasks for each row execute function private.log_task_activity();

drop trigger if exists project_activity_trigger on public.projects;
create trigger project_activity_trigger after insert or update or delete on public.projects for each row execute function private.log_project_activity();

drop trigger if exists comment_activity_trigger on public.comments;
create trigger comment_activity_trigger after insert or update or delete on public.comments for each row execute function private.log_comment_activity();

drop trigger if exists attachment_activity_trigger on public.attachments;
create trigger attachment_activity_trigger after insert or delete on public.attachments for each row execute function private.log_attachment_activity();

-- Atomic compare-and-swap update. The authenticated user is derived from auth.uid(), not the client payload.
create or replace function public.update_task_with_version(
  p_task_id uuid,
  p_expected_version integer,
  p_title text,
  p_description text,
  p_status text,
  p_priority text,
  p_assignee_id uuid,
  p_deadline timestamptz
)
returns jsonb
language plpgsql
security invoker
set search_path = public, private, pg_temp
as $$
declare
  old_task public.tasks;
  latest_task public.tasks;
  workspace uuid;
begin
  select t.* into old_task
  from public.tasks t
  join public.projects p on p.id = t.project_id
  where t.id = p_task_id
    and private.is_workspace_member(p.workspace_id);

  if old_task.id is null then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  if p_expected_version < 1 then
    return jsonb_build_object('ok', false, 'error', 'invalid_version');
  end if;

  workspace := (select p.workspace_id from public.projects p where p.id = old_task.project_id);
  if private.workspace_role(workspace) not in ('owner', 'admin', 'member') then
    return jsonb_build_object('ok', false, 'error', 'forbidden');
  end if;

  -- Transaction-local guard prevents direct UPDATEs from bypassing compare-and-swap.
  perform set_config('collabspace.expected_version', p_expected_version::text, true);

  update public.tasks t
  set title = p_title,
      description = p_description,
      status = p_status,
      priority = p_priority,
      assignee_id = p_assignee_id,
      deadline = p_deadline,
      version = t.version + 1,
      updated_at = now(),
      updated_by = (select auth.uid())
  where t.id = p_task_id
    and t.version = p_expected_version
  returning t.* into latest_task;

  if latest_task.id is null then
    select t.* into latest_task from public.tasks t where t.id = p_task_id;
    return jsonb_build_object('ok', false, 'error', 'conflict', 'latestTask', to_jsonb(latest_task));
  end if;

  return jsonb_build_object('ok', true, 'task', to_jsonb(latest_task));
exception
  when check_violation then
    return jsonb_build_object('ok', false, 'error', 'validation');
end;
$$;

revoke execute on function public.update_task_with_version(uuid, integer, text, text, text, text, uuid, timestamptz) from public;
grant execute on function public.update_task_with_version(uuid, integer, text, text, text, text, uuid, timestamptz) to authenticated;

-- RLS
alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.projects enable row level security;
alter table public.tasks enable row level security;
alter table public.comments enable row level security;
alter table public.attachments enable row level security;
alter table public.activity_logs enable row level security;

-- Profiles
create policy "profiles_select" on public.profiles for select to authenticated using (private.can_view_profile(id));
create policy "profiles_update_self" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Workspaces
create policy "workspaces_select_member" on public.workspaces for select to authenticated using (private.is_workspace_member(id));
create policy "workspaces_insert_owner" on public.workspaces for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "workspaces_update_admin" on public.workspaces for update to authenticated using (private.workspace_role(id) in ('owner','admin')) with check (private.workspace_role(id) in ('owner','admin'));
create policy "workspaces_delete_owner" on public.workspaces for delete to authenticated using (private.workspace_role(id) = 'owner');

-- Memberships
create policy "members_select_member" on public.workspace_members for select to authenticated using (private.is_workspace_member(workspace_id));
create policy "members_insert_admin" on public.workspace_members for insert to authenticated with check (private.workspace_role(workspace_id) in ('owner','admin') or (private.is_workspace_owner(workspace_id) and user_id = (select auth.uid()) and role = 'owner'));
create policy "members_update_admin" on public.workspace_members for update to authenticated using (private.workspace_role(workspace_id) in ('owner','admin')) with check (private.workspace_role(workspace_id) in ('owner','admin'));
create policy "members_delete_admin" on public.workspace_members for delete to authenticated using (private.workspace_role(workspace_id) in ('owner','admin'));

-- Projects
create policy "projects_select_member" on public.projects for select to authenticated using (private.is_workspace_member(workspace_id));
create policy "projects_insert_writer" on public.projects for insert to authenticated with check (private.can_write_workspace(workspace_id));
create policy "projects_update_writer" on public.projects for update to authenticated using (private.can_write_workspace(workspace_id)) with check (private.can_write_workspace(workspace_id));
create policy "projects_delete_admin" on public.projects for delete to authenticated using (private.workspace_role(workspace_id) in ('owner','admin'));

-- Tasks
create policy "tasks_select_member" on public.tasks for select to authenticated using (
  exists (select 1 from public.projects p where p.id = project_id and private.is_workspace_member(p.workspace_id))
);
create policy "tasks_insert_writer" on public.tasks for insert to authenticated with check (
  created_by = (select auth.uid())
  and exists (select 1 from public.projects p where p.id = project_id and private.can_write_workspace(p.workspace_id))
);
create policy "tasks_update_writer" on public.tasks for update to authenticated using (
  exists (select 1 from public.projects p where p.id = project_id and private.can_write_workspace(p.workspace_id))
) with check (
  updated_by = (select auth.uid())
  and exists (select 1 from public.projects p where p.id = project_id and private.can_write_workspace(p.workspace_id))
);
create policy "tasks_delete_writer" on public.tasks for delete to authenticated using (
  exists (select 1 from public.projects p where p.id = project_id and private.can_write_workspace(p.workspace_id))
);

-- Comments
create policy "comments_select_member" on public.comments for select to authenticated using (
  exists (
    select 1 from public.tasks t
    join public.projects p on p.id = t.project_id
    where t.id = task_id and private.is_workspace_member(p.workspace_id)
  )
);
create policy "comments_insert_writer" on public.comments for insert to authenticated with check (
  created_by = (select auth.uid())
  and exists (
    select 1 from public.tasks t
    join public.projects p on p.id = t.project_id
    where t.id = task_id and private.can_write_workspace(p.workspace_id)
  )
);
create policy "comments_update_author" on public.comments for update to authenticated using (created_by = (select auth.uid())) with check (created_by = (select auth.uid()));
create policy "comments_delete_author" on public.comments for delete to authenticated using (created_by = (select auth.uid()) or exists (
  select 1 from public.tasks t join public.projects p on p.id=t.project_id where t.id=task_id and private.workspace_role(p.workspace_id) in ('owner','admin')
));

-- Attachments
create policy "attachments_select_member" on public.attachments for select to authenticated using (
  exists (select 1 from public.projects p where p.id = project_id and private.is_workspace_member(p.workspace_id))
);
create policy "attachments_insert_writer" on public.attachments for insert to authenticated with check (
  uploaded_by = (select auth.uid())
  and exists (select 1 from public.projects p where p.id = project_id and private.can_write_workspace(p.workspace_id))
);
create policy "attachments_delete_writer" on public.attachments for delete to authenticated using (
  uploaded_by = (select auth.uid())
  or exists (select 1 from public.projects p where p.id = project_id and private.workspace_role(p.workspace_id) in ('owner','admin'))
);

-- Activity is immutable: readable by workspace members, writable only by the current actor.
create policy "activity_select_member" on public.activity_logs for select to authenticated using (private.is_workspace_member(workspace_id));
create policy "activity_insert_actor" on public.activity_logs for insert to authenticated with check (
  actor_id = (select auth.uid()) and private.is_workspace_member(workspace_id)
);

-- Realtime payloads should include enough context for the client to reconcile authoritative state.
alter table public.tasks replica identity full;
alter table public.comments replica identity full;
alter table public.attachments replica identity full;
alter table public.activity_logs replica identity full;

-- Supabase's Realtime publication is used for Postgres Changes subscriptions.
alter publication supabase_realtime add table public.tasks;
alter publication supabase_realtime add table public.comments;
alter publication supabase_realtime add table public.attachments;
alter publication supabase_realtime add table public.activity_logs;

-- Private Storage bucket. Paths are workspace_id/project_id/random-file-name.
insert into storage.buckets (id, name, public)
values ('project-files', 'project-files', false)
on conflict (id) do update set public = false;

create policy "project_files_select_member" on storage.objects for select to authenticated using (
  bucket_id = 'project-files'
  and private.is_workspace_member(((storage.foldername(name))[1])::uuid)
);
create policy "project_files_insert_writer" on storage.objects for insert to authenticated with check (
  bucket_id = 'project-files'
  and private.can_write_workspace(((storage.foldername(name))[1])::uuid)
);
create policy "project_files_update_writer" on storage.objects for update to authenticated using (
  bucket_id = 'project-files'
  and private.can_write_workspace(((storage.foldername(name))[1])::uuid)
) with check (
  bucket_id = 'project-files'
  and private.can_write_workspace(((storage.foldername(name))[1])::uuid)
);
create policy "project_files_delete_writer" on storage.objects for delete to authenticated using (
  bucket_id = 'project-files'
  and private.can_write_workspace(((storage.foldername(name))[1])::uuid)
);
