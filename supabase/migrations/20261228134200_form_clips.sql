create table public.form_video_requests (
 client_id uuid primary key references public.clients(id) on delete cascade,
 exercises text[] not null,
 created_at timestamptz not null default now()
);
alter table public.form_video_requests enable row level security;
revoke all on public.form_video_requests from public,anon,authenticated;
grant select on public.form_video_requests to authenticated;
create policy read_requested_sets on public.form_video_requests for select to authenticated using (
 exists(select 1 from public.clients c where c.id=client_id and auth.uid() in(c.profile_id,c.coach_id) and c.archived_at is null and c.deleted_at is null and c.status='active')
);
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('form-clips','form-clips',false,52428800,array['video/mp4','video/quicktime','video/webm']);
create policy form_clips_select on storage.objects for select to authenticated using (
 bucket_id='form-clips' and exists(
 select 1 from public.form_video_requests r join public.clients c on c.id=r.client_id
 where c.id::text=split_part(objects.name,'/',1)
 and auth.uid() in(c.profile_id,c.coach_id)
 and objects.owner_id=c.profile_id::text
 
 ));
create policy form_clips_insert on storage.objects for insert to authenticated with check (
 bucket_id='form-clips' and exists(
 select 1 from public.form_video_requests r join public.clients c on c.id=r.client_id
 where c.id::text=split_part(objects.name,'/',1)
 and auth.uid()=c.profile_id
 and objects.owner_id=c.profile_id::text
 and split_part(split_part(objects.name,'/',2),'-',1)=any(r.exercises)
 and objects.name ~ '^[a-f0-9-]+/[a-z]+-[a-f0-9-]{36}[.](mov|mp4|webm)$'
 ));
create policy form_clips_delete on storage.objects for delete to authenticated using (
 bucket_id='form-clips' and exists(
 select 1 from public.form_video_requests r join public.clients c on c.id=r.client_id
 where c.id::text=split_part(objects.name,'/',1)
 and auth.uid()=c.profile_id
 and objects.owner_id=c.profile_id::text
 
 ));