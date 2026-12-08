-- NeuroQuant hourly telemetry core schema. Safe to apply more than once.
create table if not exists public.cycle_runs (
  cycle_ts timestamptz primary key,
  status text not null check (status in ('running', 'complete', 'partial', 'failed')),
  data_mode text not null check (data_mode in ('live', 'delayed', 'last_close', 'simulated_sandbox')),
  prices_ok integer not null default 0,
  news_sources_ok integer not null default 0,
  ai_calls_made integer not null default 0,
  as_of_utc timestamptz,
  error_summary text,
  completed_at timestamptz not null default now()
);

alter table public.cycle_runs add column if not exists as_of_utc timestamptz;

create table if not exists public.snapshots (
  id bigint generated always as identity primary key,
  ticker text not null,
  cycle_ts timestamptz not null,
  as_of_utc timestamptz not null,
  data_mode text not null,
  price numeric(12,4) not null check (price > 0),
  volume bigint,
  ve numeric(10,6),
  ifs numeric(10,6),
  payload jsonb not null default '{}'::jsonb,
  unique (ticker, cycle_ts)
);

create table if not exists public.bucket_assignments (
  id bigint generated always as identity primary key,
  ticker text not null,
  cycle_ts timestamptz not null,
  bucket smallint not null check (bucket in (1, 2, 3)),
  unique (ticker, cycle_ts)
);

create table if not exists public.snapshot_diffs (
  id bigint generated always as identity primary key,
  ticker text not null,
  cycle_ts timestamptz not null,
  lookback_hours smallint not null check (lookback_hours in (1, 2, 3)),
  diff_status text not null check (diff_status in ('ok', 'gap_or_open', 'halted', 'missing_prior')),
  price_delta_pct numeric(10,4),
  ve_delta numeric(10,6),
  ifs_delta numeric(10,6),
  from_bucket smallint check (from_bucket in (1, 2, 3)),
  to_bucket smallint check (to_bucket in (1, 2, 3)),
  unique (ticker, cycle_ts, lookback_hours)
);

create table if not exists public.catalyst_verdicts (
  id bigint generated always as identity primary key,
  ticker text not null,
  cycle_ts timestamptz not null,
  trigger_type text not null check (trigger_type in ('bucket1', 'migration')),
  catalyst_type text not null check (catalyst_type in ('zero_news', 'news', 'policy_filing', 'feed_unavailable', 'none')),
  headline_count integer not null default 0,
  verdict text not null,
  sources jsonb not null default '[]'::jsonb,
  model_used text not null,
  created_at timestamptz not null default now(),
  unique (ticker, cycle_ts, trigger_type)
);

create index if not exists idx_snapshots_ticker_cycle_ts on public.snapshots (ticker, cycle_ts desc);
create index if not exists idx_bucket_assignments_cycle_ts on public.bucket_assignments (cycle_ts desc);
create index if not exists idx_snapshot_diffs_ticker_cycle_ts on public.snapshot_diffs (ticker, cycle_ts desc);
create index if not exists idx_catalyst_verdicts_ticker_cycle_ts on public.catalyst_verdicts (ticker, cycle_ts desc);
create unique index if not exists uq_snapshots_ticker_cycle_ts on public.snapshots (ticker, cycle_ts);
create unique index if not exists uq_bucket_assignments_ticker_cycle_ts on public.bucket_assignments (ticker, cycle_ts);
create unique index if not exists uq_snapshot_diffs_ticker_cycle_lookback on public.snapshot_diffs (ticker, cycle_ts, lookback_hours);
create unique index if not exists uq_catalyst_verdicts_ticker_cycle_trigger on public.catalyst_verdicts (ticker, cycle_ts, trigger_type);

alter table public.cycle_runs enable row level security;
alter table public.snapshots enable row level security;
alter table public.bucket_assignments enable row level security;
alter table public.snapshot_diffs enable row level security;
alter table public.catalyst_verdicts enable row level security;

grant select on public.cycle_runs, public.snapshots, public.bucket_assignments, public.snapshot_diffs, public.catalyst_verdicts to anon, authenticated;
grant all on public.cycle_runs, public.snapshots, public.bucket_assignments, public.snapshot_diffs, public.catalyst_verdicts to service_role;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'cycle_runs' and policyname = 'Public can read cycle runs') then
    create policy "Public can read cycle runs" on public.cycle_runs for select to anon, authenticated using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'snapshots' and policyname = 'Public can read snapshots') then
    create policy "Public can read snapshots" on public.snapshots for select to anon, authenticated using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'bucket_assignments' and policyname = 'Public can read bucket assignments') then
    create policy "Public can read bucket assignments" on public.bucket_assignments for select to anon, authenticated using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'snapshot_diffs' and policyname = 'Public can read snapshot diffs') then
    create policy "Public can read snapshot diffs" on public.snapshot_diffs for select to anon, authenticated using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'catalyst_verdicts' and policyname = 'Public can read catalyst verdicts') then
    create policy "Public can read catalyst verdicts" on public.catalyst_verdicts for select to anon, authenticated using (true);
  end if;
end
$$;
