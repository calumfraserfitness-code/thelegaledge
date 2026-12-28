create table public.whoop_exports (
 client_id uuid not null references public.clients(id) on delete cascade,
 owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 kind text not null check(kind in ('Cycle','Sleep','Workout')),
 started timestamp without time zone not null,
 metrics jsonb not null check(jsonb_typeof(metrics)='object' and octet_length(metrics::text) between 3 and 4096),
 imported_at timestamptz not null default now(),
 primary key(client_id,owner_id,kind,started)
);
alter table public.whoop_exports enable row level security;
revoke all on public.whoop_exports from public,anon,authenticated;
grant select,insert,update,delete on public.whoop_exports to authenticated;
create policy own_exports on public.whoop_exports for all to authenticated
using (owner_id=auth.uid() and exists(select from public.clients c where c.id=whoop_exports.client_id and c.profile_id=auth.uid() and c.deleted_at is null and c.archived_at is null))
with check (owner_id=auth.uid() and exists(select from public.clients c where c.id=whoop_exports.client_id and c.profile_id=auth.uid() and c.deleted_at is null and c.archived_at is null));
create policy coach_reads_exports on public.whoop_exports for select to authenticated
using (exists(select from public.clients c where c.id=whoop_exports.client_id and c.profile_id=whoop_exports.owner_id and c.coach_id=auth.uid() and c.deleted_at is null and c.archived_at is null));
