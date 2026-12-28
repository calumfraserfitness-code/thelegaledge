-- Dedicated service-only storage: no browser or coach token access.
create table public.whoop_connections (
 client_id uuid primary key references public.clients(id) on delete cascade,
 profile_id uuid not null,
 whoop_user_id text not null unique,
 token_box text not null,
 expires_at timestamptz not null,
 status text not null default 'connected' check(status in ('connected','needs_reconnect')),
 scopes text[] not null default '{}',
 last_synced_at timestamptz,
 last_error text,
 next_sync_at timestamptz not null default now(),
 lease_id uuid,
 lease_until timestamptz,
 webhook_at timestamptz,
 readings jsonb not null default '{}'::jsonb
);
create index whoop_due_idx on public.whoop_connections(next_sync_at) where status='connected';
create table public.whoop_oauth_states (
 state uuid primary key,
 client_id uuid not null unique references public.clients(id) on delete cascade,
 profile_id uuid not null,
 expires_at timestamptz not null default now()+interval '10 minutes'
);
alter table public.whoop_connections enable row level security;
alter table public.whoop_oauth_states enable row level security;
revoke all on public.whoop_connections,public.whoop_oauth_states from public,anon,authenticated;
grant select,insert,update,delete on public.whoop_connections,public.whoop_oauth_states to service_role;
-- Reuse the already configured server-only health worker authentication.
create function private.dispatch_whoop_sync() returns bigint language sql security definer set search_path='' as $$
 select net.http_post(url:='https://baxvhilvrhshlfizakak.supabase.co/functions/v1/whoop',
 headers:=jsonb_build_object('Content-Type','application/json','X-Health-Worker',(select decrypted_secret from vault.decrypted_secrets where name='legal_edge_health_worker')),
 body:='{"action":"worker"}'::jsonb,timeout_milliseconds:=100000);
$$;
revoke all on function private.dispatch_whoop_sync() from public,anon,authenticated,service_role;
-- Set up schedule after WHOOP credentials and the function have been verified:
-- select cron.schedule('legal-edge-whoop-sync','*/5 * * * *','select private.dispatch_whoop_sync();');
