-- Test helpers (applied by run.sh after the migrations; never part of a migration).
create schema if not exists tests;
grant usage on schema tests to public;

-- Act as a signed-in user for the rest of the transaction.
create or replace function tests.as_user(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', uid::text, true);
  perform set_config('role', 'authenticated', true);
end $$;

create or replace function tests.as_admin() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('role', 'none', true);
end $$;

-- Number of rows a statement affected (UPDATE/DELETE/INSERT). RLS "using" failures are silent: 0 rows.
create or replace function tests.affected(q text) returns int language plpgsql as $$
declare n int;
begin
  execute q;
  get diagnostics n = row_count;
  return n;
end $$;

create or replace function tests.count(q text) returns int language plpgsql as $$
declare n int;
begin
  execute 'select count(*) from (' || q || ') t' into n;
  return n;
end $$;

-- Statement must fail with the expected SQLSTATE (default 42501 = RLS / insufficient privilege).
create or replace function tests.throws(q text, expected text default '42501') returns void language plpgsql as $$
declare got text; msg text;
begin
  begin
    execute q;
  exception when others then
    get stacked diagnostics got = returned_sqlstate, msg = message_text;
    if got = expected then return; end if;
    raise exception 'expected SQLSTATE % but got % (%) for: %', expected, got, msg, q;
  end;
  raise exception 'expected SQLSTATE % but the statement succeeded: %', expected, q;
end $$;

create or replace function tests.eq(label text, got anyelement, want anyelement) returns void language plpgsql as $$
begin
  if got is distinct from want then
    raise exception 'FAIL %: got %, want %', label, got, want;
  end if;
end $$;

-- Fixture ids: users owner/admin/member/outsider, workspaces W (n=1) and W2 (n=2).
create or replace function tests.u(who text) returns uuid language sql immutable as $$
  select ('00000000-0000-0000-0000-0000000000a' ||
    case who when 'owner' then 1 when 'admin' then 2 when 'member' then 3 when 'outsider' then 4 when 'newbie' then 5 end)::uuid
$$;
create or replace function tests.w(n int default 1) returns uuid language sql immutable as $$
  select ('00000000-0000-0000-0000-00000000f00' || n)::uuid
$$;
