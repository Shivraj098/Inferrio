-- Reports, leads and rate limits.
--
-- Every table is reachable only with the service-role key, which the app uses
-- on the server and never ships to the browser. Row level security is on with
-- no policies, and the anon and authenticated roles are revoked, so the public
-- API cannot read or write any of this.
--
-- To apply: Supabase dashboard > SQL Editor > paste this file > Run.

-- Shared reports. Public-safe data only: no email, company name or workload names.
create table if not exists public.reports (
  id               text primary key check (id ~ '^[A-Za-z0-9_-]{16}$'),
  created_at       timestamptz not null default now(),
  schema_version   integer not null,
  pricing_checked  date not null,
  workloads        jsonb not null,
  analysis         jsonb not null,
  savings_monthly  numeric not null,
  verdict          text not null check (verdict in ('high', 'mid', 'low'))
);

-- Private contact details, kept apart from reports and never returned by the public report page.
create table if not exists public.leads (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  report_id   text references public.reports (id) on delete set null,
  kind        text not null check (kind in ('save_report', 'talk_to_meterline', 'price_alerts')),
  email       text not null check (char_length(email) between 3 and 320),
  company     text check (char_length(company) <= 200),
  role        text check (char_length(role) <= 200),
  spend_band  text check (char_length(spend_band) <= 50)
);
create index if not exists leads_report_id_idx on public.leads (report_id);
create index if not exists leads_created_at_idx on public.leads (created_at);

-- Fixed-window request counters, keyed by a salted hash of the client IP.
create table if not exists public.rate_limits (
  bucket        text not null,
  ip_hash       text not null,
  window_start  timestamptz not null,
  count         integer not null,
  primary key (bucket, ip_hash, window_start)
);

-- Atomically counts one request and says whether it is within the limit.
-- A single INSERT ... ON CONFLICT DO UPDATE is atomic, so concurrent requests cannot both slip under the limit.
create or replace function public.check_rate_limit(
  p_bucket text,
  p_ip_hash text,
  p_max integer,
  p_window_seconds integer
) returns table (allowed boolean, retry_after integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_window timestamptz;
  v_count integer;
begin
  if p_window_seconds < 1 or p_max < 1 then
    raise exception 'invalid rate limit arguments';
  end if;

  v_window := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);

  insert into public.rate_limits as r (bucket, ip_hash, window_start, count)
  values (p_bucket, p_ip_hash, v_window, 1)
  on conflict (bucket, ip_hash, window_start) do update set count = r.count + 1
  returning r.count into v_count;

  -- Keep the table small: drop windows older than a day.
  delete from public.rate_limits where window_start < now() - interval '1 day';

  return query select
    v_count <= p_max,
    greatest(1, ceil(extract(epoch from (v_window + make_interval(secs => p_window_seconds) - now())))::integer);
end;
$$;

alter table public.reports enable row level security;
alter table public.leads enable row level security;
alter table public.rate_limits enable row level security;

revoke all on table public.reports, public.leads, public.rate_limits from anon, authenticated;
grant all on table public.reports, public.leads, public.rate_limits to service_role;
revoke all on function public.check_rate_limit(text, text, integer, integer) from public, anon, authenticated;
grant execute on function public.check_rate_limit(text, text, integer, integer) to service_role;
