-- user_workspace_ids is SECURITY DEFINER and callable over RPC: it must not reveal other users' workspaces.

select tests.as_user(tests.u('outsider'));
select tests.eq('cannot list another user''s workspaces',
  tests.count($$ select public.user_workspace_ids(tests.u('owner')) $$), 0);
select tests.eq('can list own workspaces',
  tests.count($$ select public.user_workspace_ids(tests.u('outsider')) $$), 1);

select tests.as_user(tests.u('member'));
select tests.eq('member lists exactly their workspace',
  tests.count($$ select public.user_workspace_ids(tests.u('member')) $$), 1);
