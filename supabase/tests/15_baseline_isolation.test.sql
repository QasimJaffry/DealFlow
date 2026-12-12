-- Behaviour that must keep working after hardening: onboarding and tenant isolation.

-- Onboarding flow, exactly as apps/web/src/app/onboarding/page.tsx does it.
select tests.as_admin();
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000b1', 'new@example.test');
select tests.as_user('00000000-0000-0000-0000-0000000000b1');
insert into public.workspaces (id, name, slug, owner_id)
  values ('00000000-0000-0000-0000-00000000f0b1', 'New', 'new', '00000000-0000-0000-0000-0000000000b1')
  returning id;
select tests.eq('creator can add themselves as owner',
  tests.affected($$ insert into public.workspace_members (workspace_id, user_id, role)
    values ('00000000-0000-0000-0000-00000000f0b1', '00000000-0000-0000-0000-0000000000b1', 'owner') $$), 1);
select tests.eq('creator can point their profile at the new workspace',
  tests.affected($$ update public.profiles set workspace_id = '00000000-0000-0000-0000-00000000f0b1'
                    where id = '00000000-0000-0000-0000-0000000000b1' $$), 1);

-- Tenant isolation on a domain table.
select tests.as_user(tests.u('member'));
select tests.eq('member can create a client in their workspace',
  tests.affected($$ insert into public.clients (workspace_id, name) values (tests.w(1), 'Acme') $$), 1);
select tests.throws($$ insert into public.clients (workspace_id, name) values (tests.w(2), 'Leak') $$);
select tests.as_user(tests.u('outsider'));
select tests.eq('outsider cannot see W''s clients',
  tests.count($$ select 1 from public.clients where workspace_id = tests.w(1) $$), 0);
