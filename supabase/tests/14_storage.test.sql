-- Object paths are {workspace_id}/{deal_id}/{file}. Policies must gate on the workspace and must
-- never raise on a malformed path (a cast error would break listing for every user).

select tests.as_admin();
insert into storage.objects (bucket_id, name) values
  ('dealflow-files', tests.w(1)::text || '/deal/a.txt'),
  ('dealflow-files', tests.w(2)::text || '/deal/b.txt'),
  ('dealflow-files', 'not-a-uuid/c.txt');

select tests.as_user(tests.u('member'));
select tests.eq('member lists only their workspace''s objects',
  tests.count($$ select 1 from storage.objects where bucket_id = 'dealflow-files' $$), 1);
select tests.eq('member can upload into their workspace',
  tests.affected($$ insert into storage.objects (bucket_id, name)
                    values ('dealflow-files', tests.w(1)::text || '/deal/new.txt') $$), 1);
select tests.throws($$ insert into storage.objects (bucket_id, name)
                       values ('dealflow-files', tests.w(2)::text || '/deal/evil.txt') $$);
select tests.throws($$ insert into storage.objects (bucket_id, name)
                       values ('dealflow-files', 'not-a-uuid/evil.txt') $$);

select tests.as_user(tests.u('outsider'));
select tests.eq('outsider cannot delete W''s object',
  tests.affected($$ delete from storage.objects where name like tests.w(1)::text || '/%' $$), 0);
select tests.eq('outsider sees only their own workspace''s object',
  tests.count($$ select 1 from storage.objects where bucket_id = 'dealflow-files' $$), 1);
