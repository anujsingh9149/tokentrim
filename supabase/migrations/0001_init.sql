-- TokenTrim schema. Run in the Supabase SQL editor (or `supabase db push`).
-- All tables have RLS enabled with NO policies: only the server's service-role key can touch them.

create extension if not exists pgcrypto;

-- ---------- LLM spend cap (atomic) ----------
create table if not exists llm_budget (
  day date primary key,
  spent_usd numeric(12,6) not null default 0 check (spent_usd >= 0)
);

-- Reserves p_cost against today's (UTC) cap. Returns false, and changes nothing, if it would exceed p_cap.
-- The conditional UPDATE is a single atomic statement, so concurrent requests cannot overshoot the cap.
create or replace function reserve_llm_budget(p_cost numeric, p_cap numeric)
returns boolean language plpgsql security definer set search_path = public as $$
declare d date := (now() at time zone 'utc')::date;
begin
  insert into llm_budget(day, spent_usd) values (d, 0) on conflict (day) do nothing;
  update llm_budget set spent_usd = spent_usd + p_cost
    where day = d and spent_usd + p_cost <= p_cap;
  return found;
end $$;

-- Settles a reservation with the real cost (delta may be negative).
create or replace function adjust_llm_budget(p_delta numeric)
returns void language plpgsql security definer set search_path = public as $$
declare d date := (now() at time zone 'utc')::date;
begin
  insert into llm_budget(day, spent_usd) values (d, 0) on conflict (day) do nothing;
  update llm_budget set spent_usd = greatest(0, spent_usd + p_delta) where day = d;
end $$;

-- ---------- Rate limiting (fixed window, atomic) ----------
create table if not exists rate_limits (
  key text not null,
  window_start timestamptz not null,
  hits integer not null default 0,
  primary key (key, window_start)
);

create or replace function check_rate_limit(p_key text, p_limit integer, p_window_seconds integer)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  w timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  c integer;
begin
  insert into rate_limits(key, window_start, hits) values (p_key, w, 1)
    on conflict (key, window_start) do update set hits = rate_limits.hits + 1
    returning hits into c;
  delete from rate_limits where window_start < now() - interval '2 days';
  return c <= p_limit;
end $$;

-- ---------- Reports, workloads, leads ----------
create table if not exists reports (
  id text primary key check (id ~ '^[A-Za-z0-9_-]{10,32}$'),   -- unguessable public id
  created_at timestamptz not null default now(),
  totals jsonb not null,            -- headline numbers (public)
  pricing_checked_on date not null  -- date the catalogue was last verified
);

create table if not exists workloads (
  id uuid primary key default gen_random_uuid(),
  report_id text not null references reports(id) on delete cascade,
  position smallint not null,
  input jsonb not null,             -- the WorkloadLine
  result jsonb not null,            -- the calculated LineResult summary (public)
  unique (report_id, position)
);

create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  report_id text references reports(id) on delete set null,
  email text not null check (position('@' in email) > 1 and length(email) <= 254),
  company text check (length(company) <= 120),
  role text check (length(role) <= 120),
  spend_band text check (spend_band in ('<1k','1k-5k','5k-20k','20k-100k','100k+')),
  kind text not null default 'report' check (kind in ('report','price_alert'))
);
create index if not exists leads_report_idx on leads(report_id);

alter table llm_budget enable row level security;
alter table rate_limits enable row level security;
alter table reports enable row level security;
alter table workloads enable row level security;
alter table leads enable row level security;
-- Intentionally no policies. Public report pages are served by a server route that selects only public columns.
