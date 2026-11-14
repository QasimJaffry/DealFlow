-- A profile may only point at a workspace its user belongs to.

select tests.as_user(tests.u('member'));
select tests.throws($$ update public.profiles set workspace_id = tests.w(2) where id = tests.u('member') $$);
select tests.eq('can point at own workspace',
  tests.affected($$ update public.profiles set workspace_id = tests.w(1) where id = tests.u('member') $$), 1);
select tests.eq('can clear the workspace',
  tests.affected($$ update public.profiles set workspace_id = null where id = tests.u('member') $$), 1);
select tests.eq('can edit own name',
  tests.affected($$ update public.profiles set full_name = 'M' where id = tests.u('member') $$), 1);
select tests.eq('cannot edit someone else''s profile',
  tests.affected($$ update public.profiles set full_name = 'x' where id = tests.u('owner') $$), 0);

select tests.as_user(tests.u('outsider'));
select tests.throws($$ update public.profiles set workspace_id = tests.w(1) where id = tests.u('outsider') $$);
