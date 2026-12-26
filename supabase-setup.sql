-- Kalpa HR Workboard: run ONCE in a NEW Supabase project's SQL editor.
-- No sample employees or tasks are inserted in shared mode.
begin;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 100),
  title text not null default '',
  role text not null check (role in ('manager','employee')),
  manager_id uuid references public.profiles(id) on delete set null,
  check (manager_id is distinct from id)
);
create index profiles_manager_idx on public.profiles(manager_id);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 1 and 150),
  description text not null default '' check (char_length(description)<=4000),
  assignee_id uuid not null references public.profiles(id) on delete restrict,
  created_by uuid not null references public.profiles(id) on delete restrict,
  status text not null default 'notyet' check (status in ('completed','progress','ongoing','notyet')),
  priority text not null default 'medium' check (priority in ('low','medium','high')),
  start_date date not null,
  due_date date not null check (due_date >= start_date),
  created_at timestamptz not null default now()
);
create index tasks_assignee_idx on public.tasks(assignee_id);
create index tasks_due_idx on public.tasks(due_date);

alter table public.profiles enable row level security;
alter table public.tasks enable row level security;

-- Fixed search_path and fully qualified relations prevent search-path hijacking.
create function public.hr_is_manager() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.profiles p where p.id = auth.uid() and p.role = 'manager');
$$;
create function public.hr_manages(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.hr_is_manager() and (target = auth.uid() or exists (
    select 1 from public.profiles p where p.id = target and p.manager_id = auth.uid()
  ));
$$;
revoke all on function public.hr_is_manager() from public, anon;
revoke all on function public.hr_manages(uuid) from public, anon;
grant execute on function public.hr_is_manager() to authenticated;
grant execute on function public.hr_manages(uuid) to authenticated;

-- Users may see their own profile, direct reportee profiles and their manager.
create function public.hr_my_manager() returns uuid
language sql stable security definer set search_path = '' as $$
  select manager_id from public.profiles where id = auth.uid();
$$;
revoke all on function public.hr_my_manager() from public, anon;
grant execute on function public.hr_my_manager() to authenticated;

create policy profile_view on public.profiles for select to authenticated
  using (id = auth.uid() or (public.hr_is_manager() and manager_id = auth.uid()) or id = public.hr_my_manager());

create policy task_view on public.tasks for select to authenticated
  using (assignee_id = auth.uid() or public.hr_manages(assignee_id));
create policy task_insert on public.tasks for insert to authenticated
  with check (public.hr_manages(assignee_id) and created_by = auth.uid());
create policy task_update on public.tasks for update to authenticated
  using (assignee_id = auth.uid() or public.hr_manages(assignee_id))
  with check (assignee_id = auth.uid() or public.hr_manages(assignee_id));
create policy task_delete on public.tasks for delete to authenticated
  using (public.hr_manages(assignee_id));

-- Row rules govern WHO may update; this trigger also governs WHICH fields.
-- Reportees can change status only. Nobody using an authenticated client may
-- change a task's original ID, creation time, or creator.
create function public.hr_restrict_task_changes() returns trigger
language plpgsql set search_path = '' as $$
begin
  if auth.uid() is null then return new; end if;
  if new.id is distinct from old.id or new.created_by is distinct from old.created_by
     or new.created_at is distinct from old.created_at then
    raise exception 'Task identity and creator cannot be changed';
  end if;
  if not public.hr_manages(old.assignee_id) then
    if new.assignee_id is distinct from old.assignee_id
      or new.title is distinct from old.title
      or new.description is distinct from old.description
      or new.priority is distinct from old.priority
      or new.start_date is distinct from old.start_date
      or new.due_date is distinct from old.due_date then
      raise exception 'Reportees can change task status only';
    end if;
  elsif not public.hr_manages(new.assignee_id) then
    raise exception 'Managers can assign tasks only to themselves or their direct reportees';
  end if;
  return new;
end;
$$;
create trigger hr_task_changes before update on public.tasks
  for each row execute function public.hr_restrict_task_changes();

revoke all on public.profiles, public.tasks from anon;
revoke all on public.profiles, public.tasks from authenticated;
grant select on public.profiles to authenticated;
grant select, insert, update, delete on public.tasks to authenticated;

commit;

-- ADMIN SETUP (run separately after creating accounts in Authentication > Users).
-- Replace the example emails and names with authorized employees. Never put
-- real employee information into a public GitHub repository.
--
-- insert into public.profiles (id, name, title, role)
-- select id, 'HR Manager Name', 'HR Manager', 'manager'
-- from auth.users where email = 'manager@example.com';
--
-- insert into public.profiles (id, name, title, role, manager_id)
-- select u.id, 'Reportee Name', 'HR Executive', 'employee', m.id
-- from auth.users u cross join auth.users m
-- where u.email = 'reportee@example.com' and m.email = 'manager@example.com';
--
-- Repeat for each employee. To allow a reportee to manage their own reportees,
-- create the person's profile with role 'manager' and assign a manager_id.
-- Change reporting mappings through this SQL editor as an authorized admin.
