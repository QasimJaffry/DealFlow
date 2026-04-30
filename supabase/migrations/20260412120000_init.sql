-- Dealflow AI — core schema + RLS (Supabase Postgres)

create extension if not exists "pgcrypto";

-- ——— Workspaces ———
create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  owner_id uuid not null references auth.users (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.workspace_members (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'admin', 'member')),
  created_at timestamptz not null default now(),
  unique (workspace_id, user_id)
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  workspace_id uuid references public.workspaces (id) on delete set null,
  full_name text,
  email text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ——— Domain ———
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name text not null,
  company text,
  email text,
  phone text,
  notes text,
  tags jsonb not null default '[]'::jsonb,
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.deals (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  client_id uuid references public.clients (id) on delete set null,
  owner_id uuid not null references auth.users (id),
  title text not null,
  description text,
  stage text not null default 'lead',
  status text not null default 'open' check (status in ('open', 'archived')),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'urgent')),
  value numeric,
  currency text,
  source text,
  last_activity_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.activities (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  deal_id uuid not null references public.deals (id) on delete cascade,
  actor_id uuid not null references auth.users (id),
  type text not null,
  title text not null default '',
  body text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.notes (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  deal_id uuid not null references public.deals (id) on delete cascade,
  activity_id uuid references public.activities (id) on delete set null,
  author_id uuid not null references auth.users (id),
  source_type text not null default 'typed',
  raw_text text not null,
  transcript_text text,
  created_at timestamptz not null default now()
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  deal_id uuid references public.deals (id) on delete set null,
  activity_id uuid references public.activities (id) on delete set null,
  assignee_id uuid references auth.users (id),
  created_by uuid not null references auth.users (id),
  title text not null,
  description text,
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'done', 'cancelled')),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'urgent')),
  due_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  deal_id uuid references public.deals (id) on delete cascade,
  task_id uuid references public.tasks (id) on delete cascade,
  user_id uuid not null references auth.users (id),
  title text not null,
  due_at timestamptz not null,
  status text not null default 'pending' check (status in ('pending', 'sent', 'dismissed')),
  channel text,
  created_at timestamptz not null default now()
);

create table public.files (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  deal_id uuid references public.deals (id) on delete set null,
  activity_id uuid references public.activities (id) on delete set null,
  uploaded_by uuid not null references auth.users (id),
  file_name text not null,
  mime_type text,
  storage_path text not null,
  size_bytes bigint,
  created_at timestamptz not null default now()
);

create table public.ai_generations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  deal_id uuid references public.deals (id) on delete set null,
  activity_id uuid references public.activities (id) on delete set null,
  note_id uuid references public.notes (id) on delete set null,
  kind text not null,
  provider text not null,
  model text,
  input_snapshot jsonb not null default '{}'::jsonb,
  output_text text,
  output_json jsonb,
  status text not null default 'pending' check (status in ('pending', 'completed', 'failed')),
  created_at timestamptz not null default now()
);

-- ——— Auth profile bootstrap ———
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', '')
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ——— Helper: user workspace ids ———
create or replace function public.user_workspace_ids(uid uuid)
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select workspace_id from public.workspace_members where user_id = uid
  union
  select id from public.workspaces where owner_id = uid;
$$;

-- ——— RLS ———
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.profiles enable row level security;
alter table public.clients enable row level security;
alter table public.deals enable row level security;
alter table public.activities enable row level security;
alter table public.notes enable row level security;
alter table public.tasks enable row level security;
alter table public.reminders enable row level security;
alter table public.files enable row level security;
alter table public.ai_generations enable row level security;

-- Profiles: self read/update
create policy "profiles_select_own" on public.profiles for select using (id = auth.uid());
create policy "profiles_update_own" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

-- Workspaces: members
create policy "workspaces_select" on public.workspaces for select using (id in (select public.user_workspace_ids(auth.uid())));
create policy "workspaces_insert" on public.workspaces for insert with check (owner_id = auth.uid());
create policy "workspaces_update" on public.workspaces for update using (id in (select public.user_workspace_ids(auth.uid())));

-- Workspace members
create policy "wm_select" on public.workspace_members for select using (workspace_id in (select public.user_workspace_ids(auth.uid())));
create policy "wm_insert" on public.workspace_members for insert with check (
  workspace_id in (select public.user_workspace_ids(auth.uid()))
);
create policy "wm_update" on public.workspace_members for update using (workspace_id in (select public.user_workspace_ids(auth.uid())));

-- Generic workspace-scoped tables
create policy "clients_all" on public.clients for all using (workspace_id in (select public.user_workspace_ids(auth.uid())))
  with check (workspace_id in (select public.user_workspace_ids(auth.uid())));

create policy "deals_all" on public.deals for all using (workspace_id in (select public.user_workspace_ids(auth.uid())))
  with check (workspace_id in (select public.user_workspace_ids(auth.uid())));

create policy "activities_all" on public.activities for all using (workspace_id in (select public.user_workspace_ids(auth.uid())))
  with check (workspace_id in (select public.user_workspace_ids(auth.uid())));

create policy "notes_all" on public.notes for all using (workspace_id in (select public.user_workspace_ids(auth.uid())))
  with check (workspace_id in (select public.user_workspace_ids(auth.uid())));

create policy "tasks_all" on public.tasks for all using (workspace_id in (select public.user_workspace_ids(auth.uid())))
  with check (workspace_id in (select public.user_workspace_ids(auth.uid())));

create policy "reminders_all" on public.reminders for all using (workspace_id in (select public.user_workspace_ids(auth.uid())))
  with check (workspace_id in (select public.user_workspace_ids(auth.uid())));

create policy "files_all" on public.files for all using (workspace_id in (select public.user_workspace_ids(auth.uid())))
  with check (workspace_id in (select public.user_workspace_ids(auth.uid())));

create policy "ai_gen_all" on public.ai_generations for all using (workspace_id in (select public.user_workspace_ids(auth.uid())))
  with check (workspace_id in (select public.user_workspace_ids(auth.uid())));

-- Indexes
create index idx_deals_workspace on public.deals (workspace_id);
create index idx_deals_stage on public.deals (workspace_id, stage);
create index idx_activities_deal on public.activities (deal_id, created_at desc);
create index idx_tasks_workspace_due on public.tasks (workspace_id, due_at);
