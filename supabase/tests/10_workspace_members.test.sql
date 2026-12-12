-- Membership management: only owner/admin can add or change members; nobody but the owner can mint owners.

-- ── visibility (before any membership changes) ────────────────────────────
select tests.as_user(tests.u('member'));
select tests.eq('member sees all 3 members', tests.count('select 1 from public.workspace_members where workspace_id = tests.w(1)'), 3);
select tests.as_user(tests.u('outsider'));
select tests.eq('outsider sees none of W''s members', tests.count('select 1 from public.workspace_members where workspace_id = tests.w(1)'), 0);

-- ── plain member ─────────────────────────────────────────────────────────────
select tests.as_user(tests.u('member'));
select tests.throws($$ insert into public.workspace_members (workspace_id, user_id, role)
  values (tests.w(1), tests.u('outsider'), 'member') $$);
select tests.throws($$ insert into public.workspace_members (workspace_id, user_id, role)
  values (tests.w(1), tests.u('outsider'), 'owner') $$);
select tests.eq('member cannot promote themselves',
  tests.affected($$ update public.workspace_members set role = 'admin'
                    where workspace_id = tests.w(1) and user_id = tests.u('member') $$), 0);
select tests.eq('member cannot demote the admin',
  tests.affected($$ update public.workspace_members set role = 'member'
                    where workspace_id = tests.w(1) and user_id = tests.u('admin') $$), 0);
select tests.eq('member cannot demote the owner',
  tests.affected($$ update public.workspace_members set role = 'member'
                    where workspace_id = tests.w(1) and user_id = tests.u('owner') $$), 0);

-- ── outsider ────────────────────────────────────────────────────────────────
select tests.as_user(tests.u('outsider'));
select tests.throws($$ insert into public.workspace_members (workspace_id, user_id, role)
  values (tests.w(1), tests.u('outsider'), 'member') $$);
select tests.throws($$ insert into public.workspace_members (workspace_id, user_id, role)
  values (tests.w(1), tests.u('outsider'), 'owner') $$);

-- ── admin ───────────────────────────────────────────────────────────────────
select tests.as_user(tests.u('admin'));
select tests.throws($$ insert into public.workspace_members (workspace_id, user_id, role)
  values (tests.w(1), tests.u('outsider'), 'owner') $$);
select tests.eq('admin can add a plain member',
  tests.affected($$ insert into public.workspace_members (workspace_id, user_id, role)
                    values (tests.w(1), tests.u('newbie'), 'member') $$), 1);
select tests.throws($$ update public.workspace_members set role = 'owner'
                       where workspace_id = tests.w(1) and user_id = tests.u('member') $$);
select tests.eq('admin can promote a member to admin',
  tests.affected($$ update public.workspace_members set role = 'admin'
                    where workspace_id = tests.w(1) and user_id = tests.u('member') $$), 1);
select tests.eq('admin cannot touch the owner row',
  tests.affected($$ update public.workspace_members set role = 'member'
                    where workspace_id = tests.w(1) and user_id = tests.u('owner') $$), 0);

-- ── owner ───────────────────────────────────────────────────────────────────
select tests.as_user(tests.u('owner'));
select tests.eq('owner can add an admin',
  tests.affected($$ insert into public.workspace_members (workspace_id, user_id, role)
                    values (tests.w(1), tests.u('outsider'), 'admin') $$), 1);
select tests.eq('owner can change a member role',
  tests.affected($$ update public.workspace_members set role = 'admin'
                    where workspace_id = tests.w(1) and user_id = tests.u('member') $$), 1);

-- ── identity columns are immutable even for the table owner ─────────────────
select tests.as_admin();
select tests.throws($$ update public.workspace_members set user_id = tests.u('outsider')
                       where workspace_id = tests.w(1) and user_id = tests.u('member') $$, '23514');
select tests.throws($$ update public.workspace_members set workspace_id = tests.w(2)
                       where workspace_id = tests.w(1) and user_id = tests.u('member') $$, '23514');
