-- Coach-managed opt-in; the existing clients RLS grants only coaches write access.
-- Initial production preferences are private account configuration, not source code.
alter table public.clients add column if not exists whoop_enabled boolean not null default false;
comment on column public.clients.whoop_enabled is 'Coach-managed visibility of manual WHOOP export and charts. Does not grant health-data access.';
