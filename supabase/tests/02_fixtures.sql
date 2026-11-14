-- Two workspaces. W is owned by owner; admin and member belong to it. X owns W2 and is an outsider to W.
-- Inserted as the table owner (RLS bypassed); the on_auth_user_created trigger creates the profiles.
-- Fixed UUIDs so failures are readable.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'owner@example.test'),
  ('00000000-0000-0000-0000-0000000000a2', 'admin@example.test'),
  ('00000000-0000-0000-0000-0000000000a3', 'member@example.test'),
  ('00000000-0000-0000-0000-0000000000a4', 'outsider@example.test'),
  ('00000000-0000-0000-0000-0000000000a5', 'newbie@example.test');

insert into public.workspaces (id, name, slug, owner_id) values
  ('00000000-0000-0000-0000-00000000f001', 'W',  'w',  '00000000-0000-0000-0000-0000000000a1'),
  ('00000000-0000-0000-0000-00000000f002', 'W2', 'w2', '00000000-0000-0000-0000-0000000000a4');

insert into public.workspace_members (workspace_id, user_id, role) values
  ('00000000-0000-0000-0000-00000000f001', '00000000-0000-0000-0000-0000000000a1', 'owner'),
  ('00000000-0000-0000-0000-00000000f001', '00000000-0000-0000-0000-0000000000a2', 'admin'),
  ('00000000-0000-0000-0000-00000000f001', '00000000-0000-0000-0000-0000000000a3', 'member'),
  ('00000000-0000-0000-0000-00000000f002', '00000000-0000-0000-0000-0000000000a4', 'owner');
