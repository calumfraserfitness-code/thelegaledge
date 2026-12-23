alter table public.clients
  add column if not exists show_client_health_summary boolean not null default true;
