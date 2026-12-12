-- Workspace settings are admin-only; ownership can only be transferred by the owner, to an existing member.

select tests.as_user(tests.u('member'));
select tests.eq('member cannot rename the workspace',
  tests.affected($$ update public.workspaces set name = 'pwned' where id = tests.w(1) $$), 0);
select tests.eq('member cannot take over ownership',
  tests.affected($$ update public.workspaces set owner_id = tests.u('member') where id = tests.w(1) $$), 0);

select tests.as_user(tests.u('outsider'));
select tests.eq('outsider cannot rename someone else''s workspace',
  tests.affected($$ update public.workspaces set name = 'pwned' where id = tests.w(1) $$), 0);
select tests.throws($$ insert into public.workspaces (name, slug, owner_id)
  values ('fake', 'fake', tests.u('owner')) $$);

select tests.as_user(tests.u('admin'));
select tests.eq('admin can rename the workspace',
  tests.affected($$ update public.workspaces set name = 'Renamed' where id = tests.w(1) $$), 1);
select tests.throws($$ update public.workspaces set owner_id = tests.u('admin') where id = tests.w(1) $$);

select tests.as_user(tests.u('owner'));
select tests.throws($$ update public.workspaces set owner_id = tests.u('outsider') where id = tests.w(1) $$, '23514');
select tests.eq('owner can transfer to an existing member',
  tests.affected($$ update public.workspaces set owner_id = tests.u('admin') where id = tests.w(1) $$), 1);
select tests.eq('ownership actually moved',
  (select owner_id from public.workspaces where id = tests.w(1)), tests.u('admin'));

-- the label rows follow the transfer: exactly one 'owner' row, held by the new owner
select tests.eq('new owner row is labelled owner',
  (select role from public.workspace_members where workspace_id = tests.w(1) and user_id = tests.u('admin')), 'owner');
select tests.eq('old owner row is demoted to admin',
  (select role from public.workspace_members where workspace_id = tests.w(1) and user_id = tests.u('owner')), 'admin');
select tests.eq('exactly one owner row',
  tests.count($$ select 1 from public.workspace_members where workspace_id = tests.w(1) and role = 'owner' $$), 1);

-- the former owner can no longer transfer it back
select tests.throws($$ update public.workspaces set owner_id = tests.u('owner') where id = tests.w(1) $$);
