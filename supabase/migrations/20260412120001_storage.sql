-- Private file bucket: object path = {workspace_id}/{deal_id}/{filename}

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'dealflow-files',
  'dealflow-files',
  false,
  52428800,
  null
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit;

create policy "dealflow_files_select"
on storage.objects for select
to authenticated
using (
  bucket_id = 'dealflow-files'
  and split_part(name, '/', 1)::uuid in (select public.user_workspace_ids(auth.uid()))
);

create policy "dealflow_files_insert"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'dealflow-files'
  and split_part(name, '/', 1)::uuid in (select public.user_workspace_ids(auth.uid()))
);

create policy "dealflow_files_delete"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'dealflow-files'
  and split_part(name, '/', 1)::uuid in (select public.user_workspace_ids(auth.uid()))
);
