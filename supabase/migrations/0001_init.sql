-- =====================================================================
-- Golf Charity Platform — Initial Schema Migration
-- =====================================================================
-- Run via: supabase db push  (or paste into Supabase SQL editor)
--
-- NOTE ON LEGAL/REGULATORY STATUS:
-- This schema implements a numbers-draw prize mechanic funded by
-- recurring subscription fees. In most jurisdictions this structure
-- (pay-to-enter + randomized prize) is regulated as gambling/lottery
-- activity, regardless of charitable framing. "Free entry route" /
-- "no purchase necessary" provisions are commonly required for
-- charity prize draws to stay outside gambling law (e.g. UK Gambling
-- Commission rules on "free draws" vs "lotteries"). NONE of that is
-- implemented here because it was not in the spec. Do not operate
-- this platform with real money before getting jurisdiction-specific
-- legal review. See README.md for details.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Extensions
-- ---------------------------------------------------------------------
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------
create type subscription_status as enum ('active', 'inactive', 'lapsed', 'cancelled', 'payment_failed');
create type subscription_plan as enum ('monthly', 'yearly');
create type draw_status as enum ('draft', 'simulation', 'published');
create type draw_type as enum ('random', 'algorithmic');
create type prize_claim_status as enum ('pending', 'approved', 'rejected', 'paid');
create type user_role as enum ('user', 'admin');

-- ---------------------------------------------------------------------
-- settings (key/value store for tunable platform parameters)
-- ---------------------------------------------------------------------
create table public.settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

insert into public.settings (key, value) values
  ('jackpot_balance', '0'::jsonb),
  -- ADR: fixed admin-configurable dollar amount contributed to the prize
  -- pool per active subscriber per draw cycle. Decoupled from Stripe price
  -- so admins can tune payout economics independently of what they charge.
  ('pool_contribution_per_subscription', '5.00'::jsonb);

-- ---------------------------------------------------------------------
-- charities
-- ---------------------------------------------------------------------
create table public.charities (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  slug text not null unique,
  description text not null default '',
  image_url text,
  upcoming_events jsonb not null default '[]'::jsonb,
  is_featured boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_charities_slug on public.charities (slug);
create index idx_charities_active on public.charities (is_active) where is_active = true;

-- ---------------------------------------------------------------------
-- users (extends auth.users)
-- ---------------------------------------------------------------------
create table public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  email text not null,
  avatar_url text,
  role user_role not null default 'user',
  subscription_status subscription_status not null default 'inactive',
  subscription_plan subscription_plan,
  subscription_id text,
  charity_id uuid references public.charities (id) on delete set null,
  charity_contribution_pct integer not null default 10,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint charity_pct_min check (charity_contribution_pct >= 10),
  constraint charity_pct_max check (charity_contribution_pct <= 100)
);

create unique index idx_users_email on public.users (email);
create index idx_users_subscription_status on public.users (subscription_status);
create index idx_users_charity_id on public.users (charity_id);

-- ---------------------------------------------------------------------
-- scores
-- ---------------------------------------------------------------------
create table public.scores (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.users (id) on delete cascade,
  score integer not null,
  played_on date not null,
  created_at timestamptz not null default now(),

  constraint score_range check (score >= 1 and score <= 45),
  constraint unique_user_date unique (user_id, played_on)
);

create index idx_scores_user_id on public.scores (user_id);
create index idx_scores_played_on on public.scores (user_id, played_on desc);

-- Trigger: enforce "rolling 5" — when a 6th score is inserted for a user,
-- delete the oldest (by played_on) so only the 5 most recent remain.
create or replace function public.enforce_rolling_five_scores()
returns trigger
language plpgsql
security definer
as $$
declare
  score_count integer;
begin
  select count(*) into score_count
  from public.scores
  where user_id = new.user_id;

  if score_count > 5 then
    delete from public.scores
    where id = (
      select id from public.scores
      where user_id = new.user_id
      order by played_on asc, created_at asc
      limit 1
    );
  end if;

  return new;
end;
$$;

create trigger trg_enforce_rolling_five_scores
  after insert on public.scores
  for each row
  execute function public.enforce_rolling_five_scores();

-- ---------------------------------------------------------------------
-- draws
-- ---------------------------------------------------------------------
create table public.draws (
  id uuid primary key default uuid_generate_v4(),
  month date not null, -- first day of the draw month
  status draw_status not null default 'draft',
  draw_type draw_type not null default 'random',
  drawn_numbers integer[],
  jackpot_amount decimal(12,2) not null default 0,
  pool_4match decimal(12,2) not null default 0,
  pool_3match decimal(12,2) not null default 0,
  total_pool decimal(12,2) not null default 0,
  subscriber_count_snapshot integer not null default 0,
  jackpot_rolled_over boolean not null default false,
  created_at timestamptz not null default now(),
  published_at timestamptz,

  constraint unique_draw_month unique (month),
  constraint drawn_numbers_length check (
    drawn_numbers is null or array_length(drawn_numbers, 1) = 5
  )
);

create index idx_draws_month on public.draws (month desc);
create index idx_draws_status on public.draws (status);

-- ---------------------------------------------------------------------
-- draw_entries
-- ---------------------------------------------------------------------
create table public.draw_entries (
  id uuid primary key default uuid_generate_v4(),
  draw_id uuid not null references public.draws (id) on delete cascade,
  user_id uuid not null references public.users (id) on delete cascade,
  scores_snapshot integer[] not null,
  match_count integer not null default 0,
  is_winner boolean not null default false,
  created_at timestamptz not null default now(),

  constraint unique_draw_user unique (draw_id, user_id),
  constraint match_count_range check (match_count >= 0 and match_count <= 5)
);

create index idx_draw_entries_draw_id on public.draw_entries (draw_id);
create index idx_draw_entries_user_id on public.draw_entries (user_id);
create index idx_draw_entries_winners on public.draw_entries (draw_id, is_winner) where is_winner = true;

-- ---------------------------------------------------------------------
-- prize_claims
-- ---------------------------------------------------------------------
create table public.prize_claims (
  id uuid primary key default uuid_generate_v4(),
  draw_entry_id uuid not null references public.draw_entries (id) on delete cascade,
  user_id uuid not null references public.users (id) on delete cascade,
  match_tier integer not null,
  prize_amount decimal(12,2) not null default 0,
  proof_url text,
  status prize_claim_status not null default 'pending',
  admin_notes text,
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  paid_at timestamptz,

  constraint match_tier_valid check (match_tier in (3, 4, 5))
);

create index idx_prize_claims_user_id on public.prize_claims (user_id);
create index idx_prize_claims_status on public.prize_claims (status);
create index idx_prize_claims_draw_entry on public.prize_claims (draw_entry_id);

-- ---------------------------------------------------------------------
-- subscriptions (audit log of Stripe subscription lifecycle)
-- ---------------------------------------------------------------------
create table public.subscriptions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.users (id) on delete cascade,
  stripe_subscription_id text not null,
  stripe_customer_id text not null,
  plan subscription_plan not null,
  status text not null,
  current_period_start timestamptz,
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint unique_stripe_subscription_id unique (stripe_subscription_id)
);

create index idx_subscriptions_user_id on public.subscriptions (user_id);
create index idx_subscriptions_customer_id on public.subscriptions (stripe_customer_id);

-- ---------------------------------------------------------------------
-- updated_at trigger helper (generic)
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger trg_users_updated_at before update on public.users
  for each row execute function public.set_updated_at();
create trigger trg_charities_updated_at before update on public.charities
  for each row execute function public.set_updated_at();
create trigger trg_subscriptions_updated_at before update on public.subscriptions
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Auto-create public.users row when a new auth.users row is created
-- ---------------------------------------------------------------------
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
as $$
begin
  insert into public.users (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', ''));
  return new;
end;
$$;

create trigger trg_on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- =====================================================================
-- Row Level Security
-- =====================================================================

alter table public.users enable row level security;
alter table public.scores enable row level security;
alter table public.charities enable row level security;
alter table public.draws enable row level security;
alter table public.draw_entries enable row level security;
alter table public.prize_claims enable row level security;
alter table public.subscriptions enable row level security;
alter table public.settings enable row level security;

-- Helper: is the current user an admin?
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.users
    where id = auth.uid() and role = 'admin'
  );
$$;

-- --- users ---
create policy "Users can view own profile" on public.users
  for select using (auth.uid() = id);
create policy "Admins can view all users" on public.users
  for select using (public.is_admin());
create policy "Users can update own profile" on public.users
  for update using (auth.uid() = id)
  with check (auth.uid() = id);
create policy "Admins can update any user" on public.users
  for update using (public.is_admin());

-- --- scores ---
create policy "Users can view own scores" on public.scores
  for select using (auth.uid() = user_id);
create policy "Admins can view all scores" on public.scores
  for select using (public.is_admin());
create policy "Users can insert own scores" on public.scores
  for insert with check (auth.uid() = user_id);
create policy "Users can update own scores" on public.scores
  for update using (auth.uid() = user_id);
create policy "Users can delete own scores" on public.scores
  for delete using (auth.uid() = user_id);

-- --- charities (public read, admin write) ---
create policy "Anyone can view active charities" on public.charities
  for select using (is_active = true or public.is_admin());
create policy "Admins can insert charities" on public.charities
  for insert with check (public.is_admin());
create policy "Admins can update charities" on public.charities
  for update using (public.is_admin());
create policy "Admins can delete charities" on public.charities
  for delete using (public.is_admin());

-- --- draws ---
create policy "Subscribers can view published draws" on public.draws
  for select using (
    status = 'published'
    or public.is_admin()
  );
create policy "Admins manage draws" on public.draws
  for all using (public.is_admin()) with check (public.is_admin());

-- --- draw_entries ---
create policy "Users can view own draw entries" on public.draw_entries
  for select using (auth.uid() = user_id);
create policy "Admins can view all draw entries" on public.draw_entries
  for select using (public.is_admin());
create policy "Admins manage draw entries" on public.draw_entries
  for all using (public.is_admin()) with check (public.is_admin());

-- --- prize_claims ---
create policy "Users can view own prize claims" on public.prize_claims
  for select using (auth.uid() = user_id);
create policy "Admins can view all prize claims" on public.prize_claims
  for select using (public.is_admin());
create policy "Users can submit own prize claims" on public.prize_claims
  for insert with check (auth.uid() = user_id);
create policy "Users can update own pending claims" on public.prize_claims
  for update using (auth.uid() = user_id and status = 'pending');
create policy "Admins manage prize claims" on public.prize_claims
  for all using (public.is_admin()) with check (public.is_admin());

-- --- subscriptions ---
create policy "Users can view own subscription history" on public.subscriptions
  for select using (auth.uid() = user_id);
create policy "Admins can view all subscriptions" on public.subscriptions
  for select using (public.is_admin());
create policy "Service role manages subscriptions" on public.subscriptions
  for all using (public.is_admin());

-- --- settings (admin only; app reads via service role in server code) ---
create policy "Admins can view settings" on public.settings
  for select using (public.is_admin());
create policy "Admins can update settings" on public.settings
  for update using (public.is_admin());

-- =====================================================================
-- Storage buckets
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('charity-images', 'charity-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('prize-proofs', 'prize-proofs', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/heic'])
on conflict (id) do nothing;

-- Charity images: public read, admin write
create policy "Public read charity images" on storage.objects
  for select using (bucket_id = 'charity-images');
create policy "Admins upload charity images" on storage.objects
  for insert with check (bucket_id = 'charity-images' and public.is_admin());
create policy "Admins update charity images" on storage.objects
  for update using (bucket_id = 'charity-images' and public.is_admin());
create policy "Admins delete charity images" on storage.objects
  for delete using (bucket_id = 'charity-images' and public.is_admin());

-- Prize proofs: private, user can upload/view own, admin can view all
create policy "Users upload own prize proofs" on storage.objects
  for insert with check (
    bucket_id = 'prize-proofs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
create policy "Users view own prize proofs" on storage.objects
  for select using (
    bucket_id = 'prize-proofs'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
  );
