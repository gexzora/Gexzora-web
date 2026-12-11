-- GEXZORA Production Supabase PostgreSQL Schema
-- Paste this script into Supabase Dashboard -> SQL Editor -> New query -> Run

create table if not exists public.plans (
  id text primary key,
  name text not null,
  price_monthly integer not null default 0,
  delay_seconds integer not null default 0,
  max_concurrent_sessions integer not null default 1,
  allowed_metrics jsonb not null default '[]'::jsonb,
  allowed_tickers jsonb not null default '["*"]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.app_users (
  id text primary key,
  auth_user_id uuid unique,
  email text not null unique,
  name text not null,
  role text not null default 'USER',
  status text not null default 'ACTIVE',
  plan_id text not null default 'free' references public.plans(id) on update cascade,
  stripe_customer_id text,
  discord_webhook_url text,
  telegram_bot_token text,
  telegram_chat_id text,
  password_hash text,
  session_ids jsonb not null default '[]'::jsonb,
  active_sessions integer not null default 0,
  last_active_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.ticker_configs (
  symbol text primary key,
  name text not null,
  category text not null default 'ETFs',
  enabled boolean not null default true,
  featured boolean not null default false,
  futures_pair text,
  default_strike_range_pct double precision not null default 3.0
);

create table if not exists public.system_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.gex_snapshots (
  id bigint generated always as identity primary key,
  ticker text not null,
  spot double precision not null,
  zero_gamma double precision not null,
  call_wall double precision not null,
  put_wall double precision not null,
  sum_gex_vol double precision not null,
  sum_gex_oi double precision not null,
  source text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_gex_snapshots_ticker_created
  on public.gex_snapshots (ticker, created_at desc);

create table if not exists public.alert_rules (
  id text primary key,
  user_id text not null,
  ticker text not null,
  target_price double precision not null,
  condition text not null,
  channel text not null,
  discord_webhook_url text,
  telegram_bot_token text,
  telegram_chat_id text,
  triggered boolean not null default false,
  triggered_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_alert_rules_user
  on public.alert_rules (user_id, created_at desc);

create table if not exists public.audit_logs (
  id text primary key,
  actor text not null,
  action text not null,
  details text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_created
  on public.audit_logs (created_at desc);

-- Row Level Security (Server backend uses SUPABASE_SECRET_KEY)
alter table public.plans enable row level security;
alter table public.app_users enable row level security;
alter table public.ticker_configs enable row level security;
alter table public.system_settings enable row level security;
alter table public.gex_snapshots enable row level security;
alter table public.alert_rules enable row level security;
alter table public.audit_logs enable row level security;

drop policy if exists "Public read plans" on public.plans;
create policy "Public read plans" on public.plans
  for select using (true);

drop policy if exists "Public read enabled tickers" on public.ticker_configs;
create policy "Public read enabled tickers" on public.ticker_configs
  for select using (enabled = true);
