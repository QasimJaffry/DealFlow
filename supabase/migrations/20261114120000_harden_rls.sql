-- Harden RLS (follow-up to 20260412120000_init.sql; do not edit the applied migration).
--
-- Problems fixed, each covered by supabase/tests/*.test.sql:
--   1. Any workspace *member* could add members, change roles (self-promote to admin/owner) and
--      edit the workspace, including owner_id (workspace takeover).
--   2. user_workspace_ids(uid) is SECURITY DEFINER and exposed over RPC with a caller-chosen uid:
--      any signed-in user could list another user's workspace ids.
--   3. A profile could be pointed at a workspace its user does not belong to.
--   4. Storage policies cast the first path segment to uuid: one malformed object name makes
--      listing raise for every user. Compare as text instead.
--   5. Onboarding bug: `insert into workspaces ... returning id` failed with an RLS violation because
--      workspaces_select relied only on a STABLE function that cannot see the row being inserted.
--
-- Roles: the workspace owner is workspaces.owner_id (source of truth). workspace_members.role
-- 'owner' | 'admin' | 'member' is a label; owners and admins can manage members, only the owner can
-- create or change 'owner' rows, and only the owner can transfer ownership (to an existing member).
-- Not covered here (see docs/security.md): member removal (no DELETE policy, so deny-all) and
-- same-workspace integrity of cross-table references (e.g. deals.client_id).

-- ——— helpers ———
create or replace function public.is_workspace_owner(ws uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.workspaces w where w.id = ws and w.owner_id = auth.uid());
$$;

create or replace function public.is_workspace_admin(ws uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_workspace_owner(ws)
      or exists (
        select 1 from public.workspace_members m
        where m.workspace_id = ws and m.user_id = auth.uid() and m.role in ('owner', 'admin')
      );
$$;

-- (2) Only ever answer for the caller. Policies already call this with auth.uid(), so they are unaffected.
create or replace function public.user_workspace_ids(uid uuid)
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select workspace_id from public.workspace_members where user_id = uid and uid = auth.uid()
  union
  select id from public.workspaces where owner_id = uid and uid = auth.uid();
$$;

-- ——— workspaces ———
-- (5) check owner_id directly so INSERT ... RETURNING can read back the new row.
drop policy "workspaces_select" on public.workspaces;
create policy "workspaces_select" on public.workspaces for select
  using (owner_id = auth.uid() or id in (select public.user_workspace_ids(auth.uid())));

-- (1) admin-only settings
drop policy "workspaces_update" on public.workspaces;
create policy "workspaces_update" on public.workspaces for update
  using (public.is_workspace_admin(id))
  with check (public.is_workspace_admin(id));

create or replace function public.guard_workspace_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.id <> old.id then
    raise exception 'workspaces.id is immutable' using errcode = '23514';
  end if;
  if new.owner_id <> old.owner_id then
    -- auth.uid() is null for the service role / SQL editor: trusted maintenance paths stay possible.
    if auth.uid() is not null and auth.uid() <> old.owner_id then
      raise exception 'only the current owner can transfer ownership' using errcode = '42501';
    end if;
    if not exists (
      select 1 from public.workspace_members m
      where m.workspace_id = old.id and m.user_id = new.owner_id
    ) then
      raise exception 'the new owner must already be a member of the workspace' using errcode = '23514';
    end if;
    -- keep the 'owner' label in step with ownership: demote the old row, promote the new one
    update public.workspace_members set role = 'admin'
      where workspace_id = old.id and user_id = old.owner_id and role = 'owner';
    update public.workspace_members set role = 'owner'
      where workspace_id = old.id and user_id = new.owner_id;
  end if;
  return new;
end;
$$;

drop trigger if exists guard_workspace_update on public.workspaces;
create trigger guard_workspace_update
  before update on public.workspaces
  for each row execute function public.guard_workspace_update();

-- ——— workspace_members ———
drop policy "wm_insert" on public.workspace_members;
create policy "wm_insert" on public.workspace_members for insert
  with check (
    public.is_workspace_owner(workspace_id)
    or (public.is_workspace_admin(workspace_id) and role <> 'owner')
  );

drop policy "wm_update" on public.workspace_members;
create policy "wm_update" on public.workspace_members for update
  using (
    public.is_workspace_owner(workspace_id)
    or (public.is_workspace_admin(workspace_id) and role <> 'owner')
  )
  with check (
    public.is_workspace_owner(workspace_id)
    or (public.is_workspace_admin(workspace_id) and role <> 'owner')
  );

create or replace function public.guard_member_update()
returns trigger
language plpgsql
as $$
begin
  if new.workspace_id <> old.workspace_id or new.user_id <> old.user_id then
    raise exception 'workspace_members.workspace_id and user_id are immutable' using errcode = '23514';
  end if;
  return new;
end;
$$;

drop trigger if exists guard_member_update on public.workspace_members;
create trigger guard_member_update
  before update on public.workspace_members
  for each row execute function public.guard_member_update();

-- ——— profiles ———
-- (3) a profile may only reference a workspace the user belongs to
drop policy "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles for update
  using (id = auth.uid())
  with check (
    id = auth.uid()
    and (workspace_id is null or workspace_id in (select public.user_workspace_ids(auth.uid())))
  );

-- ——— storage ——— (4)
drop policy "dealflow_files_select" on storage.objects;
create policy "dealflow_files_select" on storage.objects for select to authenticated
  using (
    bucket_id = 'dealflow-files'
    and split_part(name, '/', 1) in (select w::text from public.user_workspace_ids(auth.uid()) as w)
  );

drop policy "dealflow_files_insert" on storage.objects;
create policy "dealflow_files_insert" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'dealflow-files'
    and split_part(name, '/', 1) in (select w::text from public.user_workspace_ids(auth.uid()) as w)
  );

drop policy "dealflow_files_delete" on storage.objects;
create policy "dealflow_files_delete" on storage.objects for delete to authenticated
  using (
    bucket_id = 'dealflow-files'
    and split_part(name, '/', 1) in (select w::text from public.user_workspace_ids(auth.uid()) as w)
  );
